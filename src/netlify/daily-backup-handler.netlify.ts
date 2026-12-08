import type { Handler } from '@netlify/functions';
import { buildClient } from '@datocms/cma-client-node';

const BACKUP_ID_PATTERN = /^backup-(\d{4}-\d{2}-\d{2})$/;
const DAY_MS = 24 * 60 * 60 * 1000;

export const dailyBackupHandler: Handler = async () => {
  const datoCmsCmaToken = process.env.DATO_CMS_CMA_TOKEN;
  const keepAtLeastDays = process.env.NETLIFY_BACKUP_KEEP_AT_LEAST_DAYS
    ? parseInt(process.env.NETLIFY_BACKUP_KEEP_AT_LEAST_DAYS)
    : 0;

  if (!datoCmsCmaToken) {
    console.error('Missing DATO_CMS_CMA_TOKEN environment variable');
    return {
      statusCode: 500,
      body: 'Missing DATO_CMS_CMA_TOKEN environment variable',
    };
  }

  if (!(keepAtLeastDays > 0)) {
    console.log(
      'NETLIFY_BACKUP_KEEP_AT_LEAST_DAYS is not set above 0, skipping backup',
    );
    return {
      statusCode: 200,
      body: 'NETLIFY_BACKUP_KEEP_AT_LEAST_DAYS is not set above 0, skipping backup',
    };
  }

  const client = buildClient({ apiToken: datoCmsCmaToken });

  try {
    const site = await client.site.find();
    if (site) {
      console.log(`Handling daily backup for site ${site.name}`, {
        name: site.name,
        domain: site.domain ?? site.internal_domain ?? 'unknown',
        NETLIFY_BACKUP_KEEP_AT_LEAST_DAYS: keepAtLeastDays,
      });
    }
  } catch (error) {
    console.warn('Error loading site info', error);
  }

  const environments = await client.environments.list();

  const mainEnvironment = environments.find(
    (environment) => environment.meta.primary,
  );

  if (!mainEnvironment) {
    console.error('No primary environment found');
    return { statusCode: 500, body: 'No primary environment found' };
  }

  const dailyBackupId = `backup-${new Date().toISOString().split('T')[0]}`;

  const previousBackups = environments.filter(
    (environment) =>
      !environment.meta.primary && BACKUP_ID_PATTERN.test(environment.id),
  );

  console.log(`Found ${previousBackups.length} previous backups`);

  // Never delete today's backup: a concurrent run may have just created it.
  const cutoff = Date.now() - keepAtLeastDays * DAY_MS;
  const backupsToDelete = previousBackups.filter((backup) => {
    if (backup.id === dailyBackupId) {
      return false;
    }
    const backupDate = new Date(backup.id.match(BACKUP_ID_PATTERN)![1]);
    return backupDate.getTime() < cutoff;
  });

  console.log(`Found ${backupsToDelete.length} backups to delete`);

  const deletions = await Promise.allSettled(
    backupsToDelete.map(async (backup) => {
      console.log(`Deleting backup ${backup.id}`);
      await client.environments.destroy(backup.id);
      console.log(`Deleted backup ${backup.id}`);
    }),
  );
  deletions.forEach((result, index) => {
    if (result.status === 'rejected') {
      console.warn(
        `Error deleting backup ${backupsToDelete[index].id}`,
        result.reason,
      );
    }
  });

  if (previousBackups.some((backup) => backup.id === dailyBackupId)) {
    console.log(`Backup ${dailyBackupId} already exists, skipping`);
    return {
      statusCode: 200,
      body: `Backup ${dailyBackupId} already exists`,
    };
  }

  console.log(`Creating backup ${dailyBackupId} of ${mainEnvironment.id}`);

  try {
    await client.environments.fork(
      mainEnvironment.id,
      { id: dailyBackupId },
      { fast: true, force: true },
    );
  } catch (error) {
    // A concurrent run created the same backup between our list and fork.
    const exists = await client.environments
      .find(dailyBackupId)
      .then(() => true)
      .catch(() => false);
    if (exists) {
      console.log(`Backup ${dailyBackupId} was created concurrently`);
      return {
        statusCode: 200,
        body: `Backup ${dailyBackupId} already exists`,
      };
    }

    console.error('Error creating backup', error);
    return { statusCode: 500, body: 'Error creating backup' };
  }

  console.log(`Backup ${dailyBackupId} created`);

  return {
    statusCode: 200,
    body: `Backup ${dailyBackupId} created for environment ${mainEnvironment.id}`,
  };
};
