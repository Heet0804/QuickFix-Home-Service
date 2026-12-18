-- Historical teardown retired by B8.
-- Never execute against production.

DO $retired$
BEGIN
    RAISE EXCEPTION
        'Historical rollback disabled. Use a disposable project reset.';
END;
$retired$;
