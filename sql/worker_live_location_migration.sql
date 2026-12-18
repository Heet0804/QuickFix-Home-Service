-- Historical migration retired by B8.
-- Current definitions are included in the synchronized snapshot.

DO $retired$
BEGIN
    RAISE EXCEPTION
        'Historical worker location migration disabled.';
END;
$retired$;
