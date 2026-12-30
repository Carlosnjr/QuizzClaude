-- Ranking (RN09 a RN14): uma linha por pessoa, com a melhor partida desde p_since.
create function public.get_leaderboard(p_since timestamptz)
returns table ("position" bigint, user_id uuid, nickname text, score smallint, completed_at timestamptz)
language sql stable set search_path = '' as $$
  with best as (
    select distinct on (g.user_id)
      g.user_id, p.nickname, g.score, g.score_advanced, g.score_intermediate, g.completed_at
    from public.games g
    join public.profiles p on p.id = g.user_id
    where g.status = 'completed' and g.completed_at >= p_since and p.nickname is not null
    order by g.user_id, g.score desc, g.score_advanced desc, g.score_intermediate desc, g.completed_at
  )
  select
    row_number() over (
      order by b.score desc, b.score_advanced desc, b.score_intermediate desc, b.completed_at, b.user_id
    ),
    b.user_id, b.nickname, b.score, b.completed_at
  from best b
$$;--> statement-breakpoint
revoke execute on function public.get_leaderboard(timestamptz) from public, anon, authenticated;
