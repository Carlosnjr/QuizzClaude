-- O navegador nunca acessa as tabelas: além da RLS sem policies, retira as permissões
-- que o Supabase concede por padrão aos papéis expostos pela API.
revoke all on all tables in schema public from anon, authenticated;--> statement-breakpoint
alter default privileges in schema public revoke all on tables from anon, authenticated;--> statement-breakpoint
alter default privileges in schema public revoke execute on functions from anon, authenticated;--> statement-breakpoint
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id) values (new.id);
  return new;
end;
$$;--> statement-breakpoint
revoke execute on function public.handle_new_user() from public, anon, authenticated;--> statement-breakpoint
create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();
