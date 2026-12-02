-- =========================================================================
-- BILLS & STOCKS — Create Admin & Staff Accounts in Supabase
-- =========================================================================
-- INSTRUCTIONS:
-- 1. Open your Supabase Project Dashboard → https://supabase.com/dashboard
-- 2. Select your project (qmvbndrxsfhpmftctfvb)
-- 3. Go to "SQL Editor" in the left menu → Click "New Query"
-- 4. Paste this ENTIRE file and click "Run"
-- 5. After it succeeds, go back to the app and login with:
--       Email:    admin@billsandstocks.com
--       Password: Admin@12345
-- =========================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Ensure email column exists on public.profiles (safe to re-run)
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS email TEXT;

DO $$
DECLARE
    -- ── ADMIN Account ───────────────────────────────────────────────────
    v_admin_email    TEXT := 'admin@billsandstocks.com';
    v_admin_pw       TEXT := 'Admin@12345';
    v_admin_name     TEXT := 'Bills & Stocks Admin';

    -- ── STAFF Account ───────────────────────────────────────────────────
    v_staff_email    TEXT := 'staff@billsandstocks.com';
    v_staff_pw       TEXT := 'Staff@12345';
    v_staff_name     TEXT := 'Bills & Stocks Staff';

    -- ── DISPATCHER Account ──────────────────────────────────────────────
    v_disp_email     TEXT := 'dispatcher@billsandstocks.com';
    v_disp_pw        TEXT := 'Dispatch@12345';
    v_disp_name      TEXT := 'Bills & Stocks Dispatcher';

    -- Loop variables
    r               RECORD;
    v_user_id       UUID;
    v_encrypted_pw  TEXT;
    v_has_provider  BOOLEAN;
BEGIN
    -- Detect Supabase schema version (provider_id column presence)
    SELECT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'auth'
          AND table_name   = 'identities'
          AND column_name  = 'provider_id'
    ) INTO v_has_provider;

    -- Iterate through all three accounts
    FOR r IN (
        SELECT v_admin_email AS email, v_admin_pw AS password,
               v_admin_name  AS full_name, 'admin'::user_role AS role
        UNION ALL
        SELECT v_staff_email, v_staff_pw, v_staff_name, 'staff'::user_role
        UNION ALL
        SELECT v_disp_email, v_disp_pw, v_disp_name, 'dispatcher'::user_role
    ) LOOP
        v_encrypted_pw := crypt(r.password, gen_salt('bf'));

        -- ── 1. Upsert into auth.users ──────────────────────────────────
        SELECT id INTO v_user_id FROM auth.users WHERE email = lower(trim(r.email));

        IF v_user_id IS NULL THEN
            -- New user: insert
            v_user_id := gen_random_uuid();

            INSERT INTO auth.users (
                instance_id,
                id,
                aud,
                role,
                email,
                encrypted_password,
                email_confirmed_at,
                raw_app_meta_data,
                raw_user_meta_data,
                created_at,
                updated_at,
                confirmation_token,
                email_change,
                email_change_token_new,
                recovery_token
            ) VALUES (
                '00000000-0000-0000-0000-000000000000',
                v_user_id,
                'authenticated',
                'authenticated',
                lower(trim(r.email)),
                v_encrypted_pw,
                now(),
                '{"provider":"email","providers":["email"]}'::jsonb,
                json_build_object('full_name', r.full_name, 'role', r.role)::jsonb,
                now(),
                now(),
                '',   -- confirmation_token (empty = already confirmed)
                '',   -- email_change
                '',   -- email_change_token_new
                ''    -- recovery_token
            );

            -- Insert identity record (Supabase auth requires this)
            IF v_has_provider THEN
                EXECUTE format(
                    'INSERT INTO auth.identities
                        (id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at)
                     VALUES (%L, %L, %L::jsonb, %L, %L, now(), now(), now())',
                    v_user_id::text,
                    v_user_id,
                    json_build_object('sub', v_user_id::text, 'email', lower(trim(r.email))),
                    'email',
                    lower(trim(r.email))
                );
            ELSE
                EXECUTE format(
                    'INSERT INTO auth.identities
                        (id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
                     VALUES (%L, %L, %L::jsonb, %L, now(), now(), now())',
                    v_user_id::text,
                    v_user_id,
                    json_build_object('sub', v_user_id::text, 'email', lower(trim(r.email))),
                    'email'
                );
            END IF;

            RAISE NOTICE 'CREATED new user: % (role: %, id: %)', r.email, r.role, v_user_id;
        ELSE
            -- Existing user: update password & metadata
            UPDATE auth.users
            SET
                encrypted_password  = v_encrypted_pw,
                email_confirmed_at  = COALESCE(email_confirmed_at, now()),
                raw_user_meta_data  = json_build_object('full_name', r.full_name, 'role', r.role)::jsonb,
                updated_at          = now(),
                -- Clear any tokens that might block login
                confirmation_token      = COALESCE(NULLIF(confirmation_token, ''), ''),
                email_change            = COALESCE(NULLIF(email_change, ''), ''),
                email_change_token_new  = COALESCE(NULLIF(email_change_token_new, ''), ''),
                recovery_token          = COALESCE(NULLIF(recovery_token, ''), '')
            WHERE id = v_user_id;

            RAISE NOTICE 'UPDATED existing user: % (role: %, id: %)', r.email, r.role, v_user_id;
        END IF;

        -- ── 2. Upsert into public.profiles ─────────────────────────────
        INSERT INTO public.profiles (id, full_name, email, role, is_active, created_at)
        VALUES (v_user_id, r.full_name, lower(trim(r.email)), r.role, true, now())
        ON CONFLICT (id) DO UPDATE SET
            full_name  = EXCLUDED.full_name,
            email      = EXCLUDED.email,
            role       = EXCLUDED.role,
            is_active  = true;

        RAISE NOTICE 'PROFILE ready for: % (role: %)', r.email, r.role;
    END LOOP;

    RAISE NOTICE '';
    RAISE NOTICE '=== ALL DONE! Login credentials ===';
    RAISE NOTICE 'Admin:      admin@billsandstocks.com  /  Admin@12345';
    RAISE NOTICE 'Staff:      staff@billsandstocks.com  /  Staff@12345';
    RAISE NOTICE 'Dispatcher: dispatcher@billsandstocks.com  /  Dispatch@12345';
END $$;
