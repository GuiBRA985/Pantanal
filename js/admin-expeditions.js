(async function () {
  "use strict";

  const P = window.PantanalGuides;
  const status = document.querySelector("#admin-expeditions-status");
  const list = document.querySelector("#admin-expeditions-list");
  const refresh = document.querySelector("#admin-expeditions-refresh");

  async function load(message = "") {
    refresh.disabled = true;
    status.textContent = "Carregando expedições…";
    list.replaceChildren();

    try {
      const { data, error } = await P.db.from("expeditions")
        .select("id,nome,guides!expeditions_proposed_by_guide_id_fkey(nome,nome_profissional)")
        .eq("ativo", false).eq("open_for_joining", true)
        .order("created_at", { ascending: false });
      if (error) throw error;

      for (const expedition of data) {
        const card = document.createElement("article");
        card.className = "panel-card";
        const title = document.createElement("h3");
        title.textContent = expedition.nome;
        card.append(title);
        if (expedition.guides) {
          const guide = document.createElement("p");
          guide.textContent = P.displayName(expedition.guides);
          card.append(guide);
        }

        const approve = document.createElement("button");
        approve.className = "button";
        approve.type = "button";
        approve.textContent = "Aprovar publicação";
        approve.addEventListener("click", async () => {
          if (!window.confirm("Publicar as vagas de " + expedition.nome + " no site?")) return;
          approve.disabled = true;
          status.textContent = "Publicando…";
          try {
            const { data: updated, error: updateError } = await P.db.from("expeditions")
              .update({ ativo: true })
              .eq("id", expedition.id).eq("ativo", false).eq("open_for_joining", true)
              .select("id").maybeSingle();
            if (updateError) throw updateError;
            await load(updated ? "Expedição aprovada para publicação." : "A expedição saiu da fila. Lista atualizada.");
          } catch (error) {
            console.error(error);
            status.textContent = "Não foi possível aprovar a expedição.";
            approve.disabled = false;
          }
        });
        card.append(approve);
        list.append(card);
      }
      status.textContent = message || (data.length ? "" : "Nenhuma expedição aguardando aprovação.");
    } catch (error) {
      console.error(error);
      status.textContent = "Não foi possível carregar a fila de expedições.";
    } finally {
      refresh.disabled = false;
    }
  }

  try {
    const session = await P.requireSession(false);
    if (!session) return;
    const { data, error } = await P.db.rpc("is_admin");
    if (error) throw error;
    if (!data) return;
    refresh.addEventListener("click", () => load());
    await load();
  } catch (error) {
    console.error(error);
    status.textContent = "Não foi possível conferir o acesso administrativo.";
  }
})();
