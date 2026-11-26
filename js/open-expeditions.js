(function () {
  "use strict";

  function element(tag, text, className) {
    const node = document.createElement(tag);
    node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  async function load(section, guideId) {
    const status = section.querySelector("[data-expedition-status]");
    const list = section.querySelector("[data-expedition-list]");
    const P = window.PantanalGuides;
    try {
      const cards = document.createDocumentFragment();
      const pageSize = 100;
      for (let offset = 0; ; offset += pageSize) {
        let query = P.db.from("public_open_expeditions")
          .select("id,nome,regiao,resumo,guide_slug,guide_name,seats")
          .order("nome").order("id").range(offset, offset + pageSize - 1);
        if (guideId) query = query.eq("guide_id", guideId);
        const { data, error } = await query;
        if (error) throw error;
        for (const expedition of data) {
          const card = element("article", "", "card");
          const body = element("div", "", "card-body");
          body.append(element("h3", expedition.nome));
          if (expedition.regiao) body.append(element("p", expedition.regiao));
          if (expedition.resumo) body.append(element("p", expedition.resumo));
          body.append(element("p", expedition.seats === 1
            ? "1 vaga disponível" : expedition.seats + " vagas disponíveis"));
          if (!guideId) {
            const guide = element("p", "");
            const link = element("a", expedition.guide_name);
            link.href = P.guidePath(expedition.guide_slug) + "#expedicoes-abertas";
            guide.append(link);
            body.append(guide);
          }
          card.append(body);
          cards.append(card);
        }
        if (data.length < pageSize) break;
      }
      status.textContent = cards.childElementCount ? "" : "Nenhuma expedição aberta no momento.";
      list.replaceChildren(cards);
    } catch (error) {
      console.error("Não foi possível carregar as expedições abertas.", error);
      status.textContent = "Não foi possível carregar as expedições. Tente novamente mais tarde.";
    }
  }

  window.PantanalOpenExpeditions = Object.freeze({ load });
  const home = document.querySelector("#conteudo > [data-open-expeditions]");
  if (home) load(home);
})();
