-- =============================================================================
-- 069_admin_dashboard_internal_accounts_and_plg.sql
-- LGA HQ: métricas sin cuentas internas y conversión PLG real.
--
-- 1) Tabla analytics_excluded_users: cuentas que no cuentan en las métricas
--    (demo, pruebas...). Las de app_admins se excluyen siempre, sin listarlas.
--    No se guardan emails en esta migración: para añadir una cuenta, ejecutar a
--    mano en el SQL Editor (cambiando el email):
--
--      insert into public.analytics_excluded_users (user_id, reason)
--      select id, 'cuenta de prueba' from auth.users
--      where lower(email) = lower('alguien@ejemplo.com')
--      on conflict (user_id) do nothing;
--
-- 2) Función nueva get_admin_dashboard_stats_v2(p_include_internal boolean).
--    La de 052 (get_admin_dashboard_stats) se deja intacta: el panel usa la v2 y,
--    si aún no existe, vuelve a la antigua. Así da igual qué se despliega antes.
--
-- Regla de exclusión: cada métrica se filtra por la cuenta que la origina
-- (el usuario, o el anfitrión del evento / la invitación / el contacto).
-- Los chequeos de datos huérfanos no se filtran.
--
-- Conversión PLG (antes contaba cualquier invitado cuyo email coincidía con un
-- usuario, aunque la cuenta existiera antes de la invitación):
--   - Población: personas que confirmaron «sí» a una invitación sin tener
--     cuenta en ese momento (ni cuenta, o cuenta creada después de su primer
--     «sí»). Se identifica a la persona por email; sin email, por invitado.
--   - Convertidas: las que se crearon cuenta después de ese primer «sí».
--   - No cuentan las invitaciones de anfitriones internos, los anfitriones que
--     se invitan a sí mismos ni las conversiones de cuentas internas.
-- =============================================================================

create table if not exists public.analytics_excluded_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  reason text,
  created_at timestamptz not null default now()
);

alter table public.analytics_excluded_users enable row level security;
-- Sin políticas: solo se lee desde funciones security definer.
revoke all on public.analytics_excluded_users from anon, authenticated;

-- Cuenta demo del showroom (066_demo_seed.sql), solo si existe.
insert into public.analytics_excluded_users (user_id, reason)
select u.id, 'demo'
from auth.users u
where u.id = 'de300000-0000-4000-a000-000000000001'
on conflict (user_id) do nothing;

create or replace function public.get_admin_dashboard_stats_v2(p_include_internal boolean default false)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  result jsonb;
  professional_types constant text[] := array[
    'networking', 'team_building', 'corporate_dinner',
    'all_hands', 'business_meeting', 'conference'
  ];
begin
  if not public.is_lga_admin() then
    raise exception 'Forbidden: admin access required';
  end if;

  with
  internal_all as (
    select user_id from public.analytics_excluded_users
    union
    select user_id from public.app_admins
  ),
  -- Vacía cuando se piden las cifras completas: los filtros dejan pasar todo.
  internal as (
    select user_id from internal_all where not p_include_internal
  ),
  users_f as (
    select u.* from auth.users u
    where u.id not in (select user_id from internal)
  ),
  events_f as (
    select e.* from public.events e
    where e.host_user_id not in (select user_id from internal)
  ),
  invitations_f as (
    select i.* from public.invitations i
    where i.host_user_id not in (select user_id from internal)
  ),
  guests_f as (
    select g.* from public.guests g
    where g.host_user_id not in (select user_id from internal)
  ),
  internal_emails as (
    select lower(trim(u.email)) as email
    from auth.users u
    where u.id in (select user_id from internal) and u.email is not null
  ),
  waitlist_f as (
    select w.* from public.waitlist_leads w
    where w.email_normalized not in (select email from internal_emails)
  ),
  -- ── PLG ──────────────────────────────────────────────────────────────────
  yes_invites as (
    select
      g.id as guest_id,
      nullif(lower(trim(g.email)), '') as email,
      g.user_id as linked_user_id,
      coalesce(i.responded_at, i.updated_at, i.created_at) as yes_at
    from invitations_f i
    join public.guests g on g.id = i.guest_id
    join auth.users h on h.id = i.host_user_id
    where i.status = 'yes'
      -- el anfitrión invitándose a sí mismo no es una conversión
      and g.user_id is distinct from i.host_user_id
      and nullif(lower(trim(g.email)), '') is distinct from lower(trim(h.email))
  ),
  people as (
    select
      coalesce(y.email, 'guest:' || y.guest_id::text) as person_key,
      min(y.email) as email,
      min(y.yes_at) as first_yes_at,
      (array_agg(y.linked_user_id) filter (where y.linked_user_id is not null))[1] as linked_user_id
    from yes_invites y
    group by 1
  ),
  people_matched as (
    select distinct on (p.person_key)
      p.person_key,
      p.first_yes_at,
      u.id as user_id,
      u.created_at as user_created_at
    from people p
    left join auth.users u
      on u.id = p.linked_user_id
      or (p.email is not null and lower(trim(u.email)) = p.email)
    order by p.person_key, u.created_at nulls last
  ),
  plg_population as (
    select pm.*
    from people_matched pm
    where (pm.user_id is null or pm.user_created_at > pm.first_yes_at)
      and (pm.user_id is null or pm.user_id not in (select user_id from internal))
  )
  select jsonb_build_object(

    'include_internal', p_include_internal,
    'excluded_accounts', (select count(*) from internal_all),

    'total_users', (select count(*) from users_f),

    'users_last_30d', (
      select count(*) from users_f
      where created_at >= now() - interval '30 days'
    ),

    'total_events', (select count(*) from events_f),

    'events_last_30d', (
      select count(*) from events_f
      where created_at >= now() - interval '30 days'
    ),

    'events_professional', (
      select count(*) from events_f e
      where lower(coalesce(e.event_type, '')) = any (professional_types)
    ),

    'events_personal', (
      select count(*) from events_f e
      where not (lower(coalesce(e.event_type, '')) = any (professional_types))
    ),

    'total_rsvps', (
      select count(*) from invitations_f
      where status in ('yes', 'no', 'maybe')
    ),

    'rsvps_last_30d', (
      select count(*) from invitations_f
      where status in ('yes', 'no', 'maybe')
        and responded_at >= now() - interval '30 days'
    ),

    -- Conversión PLG real (ver cabecera). plg_conversions se mantiene con el
    -- mismo nombre para el panel; plg_eligible es su denominador.
    'plg_conversions', (
      select count(distinct user_id) from plg_population where user_id is not null
    ),
    'plg_eligible', (select count(*) from plg_population),

    'total_unique_guests', (
      select count(distinct lower(trim(email)))
      from guests_f
      where email is not null and email <> ''
    ),

    'guests_professional', (
      select count(distinct coalesce(i.guest_id::text, nullif(lower(trim(i.invitee_email)), '')))
      from invitations_f i
      join public.events e on e.id = i.event_id
      where lower(coalesce(e.event_type, '')) = any (professional_types)
        and coalesce(i.guest_id::text, nullif(lower(trim(i.invitee_email)), '')) is not null
    ),

    'guests_personal', (
      select count(distinct coalesce(i.guest_id::text, nullif(lower(trim(i.invitee_email)), '')))
      from invitations_f i
      join public.events e on e.id = i.event_id
      where not (lower(coalesce(e.event_type, '')) = any (professional_types))
        and coalesce(i.guest_id::text, nullif(lower(trim(i.invitee_email)), '')) is not null
    ),

    'total_network_size', (select count(distinct id) from guests_f),

    'top_hosts', (
      select coalesce(jsonb_agg(row_to_json(t)::jsonb), '[]'::jsonb)
      from (
        select
          coalesce(p.full_name, split_part(u.email, '@', 1)) as name,
          u.email,
          coalesce(ec.event_count, 0) as event_count,
          coalesce(ec.confirmed_guests, 0) as confirmed_guests,
          coalesce(gc.total_contacts, 0) as total_contacts
        from users_f u
        left join public.profiles p on p.id = u.id
        left join lateral (
          select
            count(distinct e.id) as event_count,
            count(distinct i.id) filter (where i.status = 'yes') as confirmed_guests
          from public.events e
          left join public.invitations i on i.event_id = e.id
          where e.host_user_id = u.id
        ) ec on true
        left join lateral (
          select count(*) as total_contacts
          from public.guests g
          where g.host_user_id = u.id
        ) gc on true
        order by event_count desc, u.created_at desc, u.email
        limit 500
      ) t
    ),

    'recent_events', (
      select coalesce(jsonb_agg(row_to_json(t)::jsonb), '[]'::jsonb)
      from (
        select
          e.title,
          e.status,
          e.event_type,
          e.start_at,
          e.created_at,
          coalesce(p.full_name, split_part(u.email, '@', 1)) as host_name,
          (select count(*) from public.invitations i where i.event_id = e.id) as total_invited,
          (select count(*) from public.invitations i where i.event_id = e.id and i.status = 'yes') as confirmed,
          (select count(*) from public.invitations i where i.event_id = e.id and i.status = 'no') as declined,
          (select count(*) from public.invitations i where i.event_id = e.id and i.status = 'maybe') as maybe
        from events_f e
        join auth.users u on e.host_user_id = u.id
        left join public.profiles p on e.host_user_id = p.id
        order by e.created_at desc
        limit 1000
      ) t
    ),

    'recent_rsvps', (
      select coalesce(jsonb_agg(row_to_json(t)::jsonb), '[]'::jsonb)
      from (
        select
          coalesce(i.guest_display_name, g.first_name || ' ' || coalesce(g.last_name, ''), i.invitee_email, 'Anónimo') as guest_name,
          e.title as event_title,
          i.status,
          i.responded_at,
          i.rsvp_plus_one,
          i.response_note
        from invitations_f i
        join public.events e on i.event_id = e.id
        left join public.guests g on i.guest_id = g.id
        where i.status in ('yes', 'no', 'maybe')
        order by i.responded_at desc nulls last
        limit 1000
      ) t
    ),

    'daily_signups', (
      select coalesce(jsonb_agg(row_to_json(t)::jsonb), '[]'::jsonb)
      from (
        select
          date_trunc('day', created_at)::date as day,
          count(*) as count
        from users_f
        where created_at >= now() - interval '30 days'
        group by day
        order by day
      ) t
    ),

    'active_hosts', (select count(distinct host_user_id) from events_f),

    'avg_guests_per_event', (
      select coalesce(round(avg(cnt)::numeric, 1), 0)
      from (
        select e.id, count(i.id) as cnt
        from events_f e
        left join public.invitations i on i.event_id = e.id
        group by e.id
      ) sub
    ),

    'total_waitlist', (select count(*) from waitlist_f),

    'waitlist_converted', (
      select count(*) from waitlist_f w
      where w.converted_user_id is not null
         or exists (
           select 1 from auth.users u
           where lower(trim(u.email)) = w.email_normalized
         )
    ),

    'waitlist_users', (
      select coalesce(jsonb_agg(row_to_json(t)::jsonb), '[]'::jsonb)
      from (
        select
          w.email,
          w.created_at,
          (w.converted_user_id is not null or exists (
            select 1 from auth.users u
            where lower(trim(u.email)) = w.email_normalized
          )) as converted
        from waitlist_f w
        order by w.created_at desc
        limit 500
      ) t
    ),

    'trending_events', (
      select coalesce(jsonb_agg(row_to_json(t)::jsonb), '[]'::jsonb)
      from (
        select
          e.title,
          coalesce(p.full_name, split_part(u.email, '@', 1)) as host_name,
          count(i.id) as rsvps_7d
        from invitations_f i
        join public.events e on i.event_id = e.id
        join auth.users u on e.host_user_id = u.id
        left join public.profiles p on e.host_user_id = p.id
        where i.status in ('yes', 'no', 'maybe')
          and i.responded_at >= now() - interval '7 days'
        group by e.id, e.title, p.full_name, u.email
        order by rsvps_7d desc
        limit 5
      ) t
    ),

    -- Salud de datos: sin filtrar, se quiere ver todo.
    'orphan_events', (
      select count(*) from public.events e
      where not exists (
        select 1 from auth.users u where u.id = e.host_user_id
      )
    ),

    'orphan_rsvps', (
      select count(*) from public.invitations i
      where not exists (
        select 1 from public.events e where e.id = i.event_id
      )
    )

  ) into result;

  return result;
end;
$$;

revoke all on function public.get_admin_dashboard_stats_v2(boolean) from public, anon;
grant execute on function public.get_admin_dashboard_stats_v2(boolean) to authenticated;
