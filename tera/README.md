# kotbo-ui pour Tera

Composants `@kotbo/ui` pour un dashboard rendu côté serveur avec [Tera 2](https://crates.io/crates/tera).
La feuille de style est assemblée à la compilation depuis `../src/lib` : une retouche côté Svelte profite aux deux.

## Installation

```toml
[dependencies]
kotbo-ui-tera = { git = "https://github.com/Kotbo-Bot/kotbo-ui" }
tera = "2"
```

```rust
let mut tera = tera::Tera::default();
kotbo_ui_tera::register(&mut tera)?; // avant de charger vos templates
tera.load_from_glob("templates/**/*.html")?; // fonctionnalité `glob_fs` de tera
```

Servez `kotbo_ui_tera::CSS` et `kotbo_ui_tera::JS` comme fichiers statiques.

## Utilisation

```jinja
{% <kotbo.section_card title="Réglages"> %}
  {{ <kotbo.input name="prefix" label="Préfixe" value={prefix}/> }}
  {% <kotbo.button variant="primary" type="submit"> %}Enregistrer{% </kotbo.button> %}
{% </kotbo.section_card> %}
```

`button` et `input` acceptent tout autre attribut HTML ; `_` devient `-` (`data_kotbo_open="id"`).
Les noms d'attributs doivent venir du template, jamais d'une saisie utilisateur.

## Composants

`shell`, `section_card`, `button`, `input`, `textarea`, `select`, `toggle`, `tabs`, `modal`,
`badge`, `callout`, `stat_tile`, `empty_state`, `icon`, `chart`, `time_series`, `bar_list`,
`share_bar`, `sparkline`, tous préfixés par `kotbo.`.

## Icônes

Mêmes noms et mêmes dessins que `Papicon` côté Svelte. Un nom inconnu affiche un disque.

```jinja
{{ <kotbo.icon name="bell" size={16}/> }}
{% <kotbo.button icon="check"> %}Valider{% </kotbo.button> %}
```

`button`, `section_card`, `callout`, `stat_tile`, `empty_state` et les entrées de `shell` acceptent `icon`.
Après un changement des icônes côté Svelte : `bun tera/scripts/icons.mjs` depuis la racine du dépôt.

## Graphiques

Servez Chart.js 4 (`chart.umd.js`), puis `kotbo_ui_tera::CHARTS_JS` à sa suite.

```jinja
{{ <kotbo.time_series label="Messages par jour" labels={days} main={ {"label": "Messages", "values": counts} }/> }}
{{ <kotbo.chart label="Sanctions" type="doughnut" data={sanctions}/> }}
{{ <kotbo.bar_list items={channels}/> }}
```

Après une injection de HTML (htmx, `fetch`), appelez `kotboCharts(element)`.

Avec un objet écrit directement dans le template, laissez une espace avant l'accolade fermante de
l'argument (`{ {...} }`) : sans elle, Tera lit `}}` comme la fin de la balise.

## Pas encore portés

Calendrier et plages de dates, listes à recherche, toasts, shell mobile, barre de modifications non
enregistrées, `KpiTile`, `CohortTable`, `TopList`, `AnalyticsChartCard`, et sur les graphiques les
marqueurs et la sélection au clic. Le shell Tera est une version simplifiée (pas de repli de la barre
latérale ni de menu utilisateur).

## Développement

```bash
cargo test
cargo run --example demo   # écrit target/demo.html
```
