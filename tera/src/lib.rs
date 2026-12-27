//! Composants `@kotbo/ui` pour Tera 2.
use tera::{Tera, TeraResult};

/// Feuille de style complète, à servir telle quelle.
pub const CSS: &str = include_str!(concat!(env!("OUT_DIR"), "/kotbo.css"));
/// Comportements côté navigateur (modales, onglets, interrupteurs, menu).
pub const JS: &str = include_str!("../static/kotbo.js");

/// Enregistre les composants. À appeler avant de charger les templates qui les utilisent.
pub fn register(tera: &mut Tera) -> TeraResult<()> {
    tera.add_raw_template(
        "kotbo/components.html",
        include_str!("../templates/components.html"),
    )
}
