# Database operations

## Prisma migrations

New databases apply the full migration history with:

```sh
npx prisma migrate deploy
```

For an existing database created from the pre-migration HomeQ schema, first verify
that its tables match `20261212130000_initial_schema`. Then baseline that schema
and apply the new Rewards transaction migration:

```sh
npx prisma migrate resolve --applied 20261212130000_initial_schema
npx prisma migrate deploy
```

Do not mark the baseline as applied if the existing database has drifted; back it
up and reconcile the schema before deploying. The Rewards migration resets the
legacy referral, transaction, and ticket counters because the previous
registration flow counted referrals before any transaction was verified.

## Daily off-site backups

The GitHub Actions workflow `.github/workflows/database-backup.yml` creates an
encrypted MySQL dump daily at 18:17 UTC (01:17 WIB), uploads it under
`homeq/daily/`, and also supports manual runs.

Configure these repository secrets:

- `HOMEQ_DATABASE_URL`: production MySQL connection URL.
- `BACKUP_ACCESS_KEY_ID` and `BACKUP_SECRET_ACCESS_KEY`: credentials restricted
  to writing and listing the dedicated backup bucket.
- `BACKUP_ENCRYPTION_PASSPHRASE`: strong recovery passphrase; store it outside
  the backup bucket and retain it securely.

Configure these repository variables:

- `BACKUP_S3_BUCKET`: dedicated off-site bucket name.
- `BACKUP_AWS_REGION`: bucket region (use `auto` for R2).
- `BACKUP_S3_ENDPOINT`: optional S3-compatible endpoint, such as the Cloudflare
  R2 endpoint; omit it for AWS S3.

Configure the bucket to expire objects with prefix `homeq/daily/` after 30 days
using `infra/backup-lifecycle.json`. Merge this rule with any existing bucket
lifecycle rules rather than replacing them. Keep bucket access private, enable
provider-side encryption/versioning as appropriate, and periodically test a
restore using both the GPG passphrase and a downloaded dump.
