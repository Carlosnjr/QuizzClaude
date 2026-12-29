import { notFound } from "next/navigation";

/** Leva rotas desconhecidas à página 404 traduzida. */
export default function CatchAllPage() {
  notFound();
}
