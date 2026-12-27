//! `cargo run --example demo` écrit une page de démonstration dans `target/demo.html`.
use tera::{Context, Tera};

fn main() -> Result<(), Box<dyn std::error::Error>> {
    let mut tera = Tera::default();
    kotbo_ui_tera::register(&mut tera)?;
    tera.add_raw_template("demo.html", include_str!("demo.html"))?;
    let mut context = Context::new();
    context.insert("css", kotbo_ui_tera::CSS);
    context.insert("js", kotbo_ui_tera::JS);
    std::fs::write("target/demo.html", tera.render("demo.html", &context)?)?;
    Ok(())
}
