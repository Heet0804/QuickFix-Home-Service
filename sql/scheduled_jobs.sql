-- Optional scheduler for a disposable project only.
-- Never execute against production.
-- Explicit opt-in required:
-- SET quickfix.allow_dev_cron = 'yes';

BEGIN;

DO $guard$
BEGIN
    IF current_setting(
        'quickfix.allow_dev_cron', true
    ) IS DISTINCT FROM 'yes' THEN
        RAISE EXCEPTION
            'Disposable scheduler setup not authorized';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM cron.job
        WHERE jobname = 'quickfix-worker-shift-sync'
    ) THEN
        RAISE EXCEPTION 'Scheduler already exists';
    END IF;
END;
$guard$;

SELECT cron.schedule(
    'quickfix-worker-shift-sync',
    '* * * * *',
    'SELECT public.sync_emergency_availability_tracking();'
);

COMMIT;
