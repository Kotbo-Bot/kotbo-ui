//! Composants `@kotbo/ui` pour Tera 2.
use tera::{Tera, TeraResult};

mod icons;
mod sparkline;

/// Feuille de style complète, à servir telle quelle.
pub const CSS: &str = include_str!(concat!(env!("OUT_DIR"), "/kotbo.css"));
/// Comportements côté navigateur (modales, onglets, interrupteurs, menu).
pub const JS: &str = concat!(
    include_str!("../static/kotbo.js"),
    include_str!("../static/forms.js"),
    include_str!("../static/feedback.js"),
    include_str!("../static/navigation.js"),
    include_str!("../static/analytics.js"),
);
/// Rendu des graphiques. À charger après Chart.js 4 (`chart.umd.js`).
pub const CHARTS_JS: &str = include_str!("../static/charts.js");

/// Enregistre les composants. À appeler avant de charger les templates qui les utilisent.
pub fn register(tera: &mut Tera) -> TeraResult<()> {
    tera.register_function("kotbo_icon", icons::icon);
    tera.register_function("kotbo_spark", sparkline::sparkline);
    tera.register_filter("kotbo_json", json);
    tera.add_raw_templates([
        (
            "kotbo/components.html",
            include_str!("../templates/components.html"),
        ),
        ("kotbo/forms.html", include_str!("../templates/forms.html")),
        (
            "kotbo/feedback.html",
            include_str!("../templates/feedback.html"),
        ),
        (
            "kotbo/navigation.html",
            include_str!("../templates/navigation.html"),
        ),
        (
            "kotbo/analytics.html",
            include_str!("../templates/analytics.html"),
        ),
    ])
}

/// JSON destiné à un attribut HTML : renvoyé non « safe » pour que Tera l'échappe.
fn json(value: &tera::Value, _: tera::Kwargs, _: &tera::State) -> TeraResult<String> {
    serde_json::to_string(value).map_err(|e| tera::Error::message(e.to_string()))
}
