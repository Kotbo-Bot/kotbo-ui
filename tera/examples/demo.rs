//! `cargo run --example demo` écrit une page de démonstration dans `target/demo.html`.
use tera::{Context, Tera};

fn main() -> Result<(), Box<dyn std::error::Error>> {
    let mut tera = Tera::default();
    kotbo_ui_tera::register(&mut tera)?;
    tera.add_raw_template("demo.html", include_str!("demo.html"))?;
    let mut context = Context::new();
    context.insert("css", kotbo_ui_tera::CSS);
    context.insert("js", kotbo_ui_tera::JS);
    context.insert("charts_js", kotbo_ui_tera::CHARTS_JS);
    // Chart.js vient du dépôt (`bun install`) ; une application le sert elle-même.
    context.insert(
        "chartjs",
        &std::fs::read_to_string("../node_modules/chart.js/dist/chart.umd.js")?,
    );
    std::fs::write("target/demo.html", tera.render("demo.html", &context)?)?;
    Ok(())
}
