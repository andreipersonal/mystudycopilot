-- 1. Create the profiles table
create table public.profiles (
  uuid uuid not null references auth.users(id) on delete cascade primary key,
  fullname text,
  subscription_tier text,
  trial_ends_at timestamptz,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- 2. Enable Row Level Security
alter table public.profiles enable row level security;

-- 3. Allow users to select their own profile
create policy "Users can view their own profile." on public.profiles
  for select using (auth.uid() = uuid);

-- 4. Allow users to insert their own profile
create policy "Users can insert their own profile." on public.profiles
  for insert with check (auth.uid() = uuid);

-- 5. Allow users to update their own profile
create policy "Users can update their own profile." on public.profiles
  for update using (auth.uid() = uuid);

-- 6. Create a trigger to auto-insert a profile row on user signup
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (uuid, fullname)
  values (new.id, new.raw_user_meta_data->>'full_name');
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();