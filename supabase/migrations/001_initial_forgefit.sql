create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default 'ForgeFit User',
  email text not null default '',
  fitness_goal text,
  experience_level text,
  preferred_training_style text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.user_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  weekly_workout_target integer not null default 4 check (weekly_workout_target >= 0),
  default_exercise text not null default 'Bicep Curl',
  target_reps_per_set integer not null default 12 check (target_reps_per_set >= 0),
  rest_timer_duration integer not null default 60 check (rest_timer_duration >= 0),
  enable_smart_feedback boolean not null default true,
  mirror_webcam boolean not null default true,
  require_full_body_detection boolean not null default false,
  show_skeleton_overlay boolean not null default true,
  pose_confidence_threshold integer not null default 65 check (pose_confidence_threshold between 0 and 100),
  workout_reminders boolean not null default true,
  progress_summaries boolean not null default true,
  nutrition_reminders boolean not null default false,
  form_improvement_alerts boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.body_metrics (
  user_id uuid primary key references auth.users(id) on delete cascade,
  height_cm numeric(6, 2) not null default 178 check (height_cm > 0),
  current_weight_kg numeric(6, 2) not null default 78 check (current_weight_kg > 0),
  goal_weight_kg numeric(6, 2) not null default 72 check (goal_weight_kg > 0),
  age integer not null default 24 check (age between 1 and 120),
  activity_level text not null default 'Moderately active',
  height_unit text not null default 'cm' check (height_unit in ('cm', 'ft-in')),
  weight_unit text not null default 'kg' check (weight_unit in ('kg', 'lb')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.workouts (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  date text not null,
  reps integer not null default 0 check (reps >= 0),
  form integer not null default 0 check (form between 0 and 100),
  calories integer not null default 0 check (calories >= 0),
  status text not null default 'Good',
  created_at timestamptz not null default now()
);

create table if not exists public.weight_entries (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  date text not null,
  weight_kg numeric(6, 2) not null check (weight_kg > 0),
  created_at timestamptz not null default now()
);

create table if not exists public.meals (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  food text not null,
  meal_type text not null check (meal_type in ('Breakfast', 'Lunch', 'Dinner', 'Snack')),
  calories integer not null default 0 check (calories >= 0),
  protein numeric(7, 2) not null default 0 check (protein >= 0),
  carbs numeric(7, 2) not null default 0 check (carbs >= 0),
  fat numeric(7, 2) not null default 0 check (fat >= 0),
  time text not null,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.user_settings enable row level security;
alter table public.body_metrics enable row level security;
alter table public.workouts enable row level security;
alter table public.weight_entries enable row level security;
alter table public.meals enable row level security;

create policy "Profiles are viewable by owner"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Profiles are inserted by owner"
  on public.profiles for insert
  with check (auth.uid() = id);

create policy "Profiles are updated by owner"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

create policy "User settings are owner managed"
  on public.user_settings for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Body metrics are owner managed"
  on public.body_metrics for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Workouts are owner managed"
  on public.workouts for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Weight entries are owner managed"
  on public.weight_entries for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Meals are owner managed"
  on public.meals for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
