create schema if not exists rub_private;
revoke all on schema rub_private from public, anon;
grant usage on schema rub_private to authenticated;
create function rub_private.studio_factor_ok() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from auth.sessions s
    join auth.mfa_factors f on f.id=s.factor_id and f.user_id=s.user_id
    where s.id=(auth.jwt()->>'session_id')::uuid
      and s.user_id=auth.uid() and s.aal='aal2'
      and auth.jwt()->>'aal'='aal2'
      and f.factor_type='totp' and f.status='verified' and f.friendly_name='ru.b Studio'
  );
$$;
revoke all on function rub_private.studio_factor_ok() from public,anon;
grant execute on function rub_private.studio_factor_ok() to authenticated;
create function public.rub_studio_verified() returns boolean
language sql stable security invoker set search_path = '' as $$
  select rub_private.studio_factor_ok();
$$;
revoke all on function public.rub_studio_verified() from public,anon;
grant execute on function public.rub_studio_verified() to authenticated;