-- Account assignments are separate, reviewed operations scoped to one organization and term.
alter table codex.memberships
  drop constraint memberships_role_check,
  add constraint memberships_role_check check (
    role in ('contributor','reviewer','custodian','viewer','auditor','administrator','superadmin')
  ),
  add constraint memberships_permanent_check check (
    ends_at is distinct from 'infinity'::timestamptz or role is not distinct from 'superadmin'
  );
