-- CountMeInTT Development. Save a reviewed preview as an immutable evidence
-- snapshot. Active platform admins may edit the two commentary fields.
begin;

create table public.learner_report_drafts (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.student_profiles(id) on delete cascade,
  created_by uuid default auth.uid() references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  period_start date not null,
  period_end date not null,
  calculation_version smallint not null default 1 check (calculation_version > 0),
  snapshot jsonb not null check (jsonb_typeof(snapshot) = 'object'),
  admin_note text not null default '' check (char_length(admin_note) <= 4000),
  practice_focus text not null default '' check (char_length(practice_focus) <= 2000),
  check (period_start <= period_end)
);

create index learner_report_drafts_student_date_idx
  on public.learner_report_drafts (student_id, created_at desc, id desc);

alter table public.learner_report_drafts enable row level security;

revoke all on table public.learner_report_drafts from public, anon, authenticated;
grant select on table public.learner_report_drafts to authenticated;
grant insert (id, student_id, period_start, period_end, snapshot, admin_note, practice_focus)
  on public.learner_report_drafts to authenticated;
grant update (admin_note, practice_focus)
  on public.learner_report_drafts to authenticated;

create policy learner_report_drafts_admin_select
  on public.learner_report_drafts for select to authenticated
  using ((select public.is_active_admin()));

create policy learner_report_drafts_admin_insert
  on public.learner_report_drafts for insert to authenticated
  with check (
    (select public.is_active_admin())
    and created_by = (select auth.uid())
  );

create policy learner_report_drafts_admin_update
  on public.learner_report_drafts for update to authenticated
  using ((select public.is_active_admin()))
  with check ((select public.is_active_admin()));

commit;
