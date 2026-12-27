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
`badge`, `callout`, `stat_tile`, `empty_state`, tous préfixés par `kotbo.`.

Pas encore portés : icônes, graphiques, calendrier et plages de dates, listes à recherche, toasts,
shell mobile, barre de modifications non enregistrées. Le shell Tera est une version simplifiée
(pas de repli de la barre latérale ni de menu utilisateur).

## Développement

```bash
cargo test
cargo run --example demo   # écrit target/demo.html
```
