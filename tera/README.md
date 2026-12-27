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

Tous préfixés par `kotbo.`. Les arguments sont en tête de chaque définition, dans `templates/`.

| Groupe | Composants | Fichier |
| --- | --- | --- |
| Base et graphiques | `shell`, `section_card`, `button`, `input`, `textarea`, `select`, `toggle`, `tabs`, `modal`, `badge`, `callout`, `stat_tile`, `empty_state`, `icon`, `chart`, `time_series`, `bar_list`, `share_bar`, `sparkline` | `components.html` |
| Formulaires | `segmented`, `filter_pills`, `searchable_select`, `multi_select`, `color_picker`, `amount_range`, `date_range_picker`, `calendar` | `forms.html` |
| Retours | `toast_container`, `flash`, `confirm_modal`, `unsaved_changes_bar`, `inline_feedback`, `skeleton`, `analytics_skeleton`, `refresh_button`, `action_button` | `feedback.html` |
| Navigation | `menu`, `adaptive_popover`, `breadcrumbs`, `bottom_sheet`, `detail_sheet`, `list_group`, `list_row`, `settings_group`, `settings_row`, `sliding_tabs`, `kotbo_mark` | `navigation.html` |
| Statistiques | `kpi_tile`, `metric_tabs`, `top_list`, `cohort_table`, `trend_chart`, `analytics_chart_card` | `analytics.html` |

Les interactions passent par des événements DOM `kotbo:*` (sélection, changement de période, export,
déplacement dans le calendrier…) et par `window.kotboToast` et `window.kotboUnsaved` ; le détail est
dans les fichiers de `static/`.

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

## Différences avec la version Svelte

- Les emplacements libres (`snippets`) ne sont repris qu'en partie, notamment dans la barre du haut du
  shell et dans les cartes d'analyse.
- Les textes sont en français ; seuls certains composants permettent de les remplacer.
- Les menus déroulants et la bulle de dates utilisent l'API Popover : navigateurs récents seulement.
- Non vérifié : Firefox, Safari, lecteur d'écran, gestes au doigt, htmx réel.

## Développement

```bash
cargo test
cargo run --example demo   # écrit target/demo.html
```
