begin;
create schema codex;
revoke all on schema codex from public, anon, authenticated;

create table codex.challenges (
  binding text primary key,
  nonce text not null,
  expires_at timestamptz not null default now() + interval '5 minutes'
);
create table codex.people (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users on delete cascade,
  google_subject text not null unique
);
create table codex.memberships (
  person_id uuid references codex.people on delete cascade,
  organization text not null,
  role text check (role in ('contributor','reviewer','custodian','viewer','auditor','administrator')),
  starts_at timestamptz not null default now(),
  ends_at timestamptz,
  disabled boolean not null default false,
  primary key (person_id, organization)
);
create table codex.proofs (
  session_id uuid primary key references auth.sessions on delete cascade,
  person_id uuid not null references codex.people on delete cascade,
  organization text not null,
  domain text not null,
  expires_at timestamptz not null,
  logout_hash text not null unique
);
alter table codex.challenges enable row level security;
alter table codex.people enable row level security;
alter table codex.memberships enable row level security;
alter table codex.proofs enable row level security;

-- Only the server role may invoke these operations. Keep Auth tables and proof writes private.
create function public.codex_challenge(binding text, nonce text) returns void
language sql security definer set search_path = '' as $$
  delete from codex.challenges where expires_at <= now();
  delete from codex.proofs where expires_at <= now();
  insert into codex.challenges(binding,nonce) values ($1,$2);
$$;

create function public.codex_consume(binding text) returns text
language sql security definer set search_path = '' as $$
  delete from codex.challenges c where c.binding=$1 and c.expires_at>now() returning c.nonce;
$$;

create function public.codex_revoke(handle text) returns void
language sql security definer set search_path = '' as $$
  delete from codex.proofs where logout_hash=$1;
$$;

-- A verified Supabase JWT supplies uid and sid. A valid JWT alone is insufficient.
create function public.codex_access(uid uuid, sid uuid, domain text, org text, handle text) returns text
language sql security definer set search_path = '' as $$
  select m.role from codex.proofs p
  join codex.people a on a.id=p.person_id
  join auth.sessions s on s.id=p.session_id and s.user_id=a.user_id
  join auth.users u on u.id=a.user_id
  join codex.memberships m on m.person_id=a.id and m.organization=p.organization
  where a.user_id=$1 and s.id=$2 and p.domain=$3 and p.organization=$4 and p.logout_hash=$5
    and p.expires_at>now() and (s.not_after is null or s.not_after>now())
    and (u.banned_until is null or u.banned_until<=now())
    and not m.disabled and m.starts_at<=now() and m.ends_at>now()
    and exists (select from auth.identities i where i.user_id=$1
                and i.provider='google' and i.provider_id=a.google_subject)
    and not exists (select from auth.identities i where i.user_id=$1
                    and (i.provider<>'google' or i.provider_id<>a.google_subject));
$$;

create function public.codex_enroll(uid uuid, sid uuid, domain text, org text,
  subject text, expires timestamptz, handle text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  person uuid;
  grant_row codex.memberships;
  granted text;
begin
  if expires <= now() or not exists (
    select from auth.sessions s join auth.identities i on i.user_id=s.user_id
    where s.id=sid and s.user_id=uid and i.provider='google' and i.provider_id=subject
  ) or exists (select from auth.identities i where i.user_id=uid
               and (i.provider<>'google' or i.provider_id<>subject)) then
    raise exception 'identity mismatch';
  end if;

  insert into codex.people(user_id,google_subject) values (uid,subject) on conflict do nothing;
  select id into person from codex.people where user_id=uid and google_subject=subject;
  if person is null then raise exception 'identity conflict'; end if;

  insert into codex.memberships(person_id,organization) values (person,org) on conflict do nothing;
  select * into grant_row from codex.memberships where person_id=person and organization=org for update;
  if grant_row.disabled then return 'denied'; end if;
  if grant_row.role is null then return 'pending'; end if;

  insert into codex.proofs(session_id,person_id,organization,domain,expires_at,logout_hash)
    values (sid,person,org,domain,least(expires,now()+interval '1 hour'),handle);
  granted := public.codex_access(uid,sid,domain,org,handle);
  if granted is null then
    delete from codex.proofs where session_id=sid;
    return 'denied';
  end if;
  return granted;
end;
$$;

revoke execute on function public.codex_challenge(text,text), public.codex_consume(text),
  public.codex_revoke(text), public.codex_access(uuid,uuid,text,text,text),
  public.codex_enroll(uuid,uuid,text,text,text,timestamptz,text) from public, anon, authenticated;
grant execute on function public.codex_challenge(text,text), public.codex_consume(text),
  public.codex_revoke(text), public.codex_access(uuid,uuid,text,text,text),
  public.codex_enroll(uuid,uuid,text,text,text,timestamptz,text) to service_role;
commit;
