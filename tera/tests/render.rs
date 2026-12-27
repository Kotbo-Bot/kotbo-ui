use tera::{Context, Tera};

fn render(source: &str, context: &Context) -> String {
    let mut tera = Tera::default();
    kotbo_ui_tera::register(&mut tera).unwrap();
    tera.add_raw_template("page.html", source).unwrap();
    tera.render("page.html", context).unwrap()
}

#[test]
fn les_valeurs_et_attributs_sont_echappes() {
    let mut context = Context::new();
    context.insert("x", r#""><script>alert(1)</script>"#);
    let html = render(
        r#"{{ <kotbo.input name="q" value={x} data_x={x}/> }}{% <kotbo.button title={x}> %}{{ x }}{% </kotbo.button> %}"#,
        &context,
    );
    assert!(!html.contains("<script>"), "{html}");
}

#[test]
fn le_corps_html_et_les_attributs_data_passent() {
    let html = render(
        r#"{% <kotbo.button data_kotbo_open="m"> %}<b>Ok</b>{% </kotbo.button> %}"#,
        &Context::new(),
    );
    assert!(html.contains(r#"data-kotbo-open="m""#), "{html}");
    assert!(html.contains("<b>Ok</b>"), "{html}");
}

#[test]
fn les_templates_peuvent_etre_charges_depuis_un_dossier() {
    let mut tera = Tera::default();
    kotbo_ui_tera::register(&mut tera).unwrap();
    tera.load_from_glob("tests/pages/*.html").unwrap();
    let html = tera.render("page.html", &Context::new()).unwrap();
    assert!(html.contains("badge-neutral"), "{html}");
}

#[test]
fn la_feuille_de_style_est_complete() {
    let css = kotbo_ui_tera::CSS;
    assert!(!css.contains(":global("));
    for class in [
        ".btn-primary",
        ".kotbo-modal__panel",
        ".dash-shell",
        ".kotbo-switch",
    ] {
        assert!(css.contains(class), "{class}");
    }
}

#[test]
fn les_icones_se_resolvent_par_nom_et_alias() {
    let html = render(
        r#"{{ <kotbo.icon name="settings" size={16}/> }}{{ <kotbo.icon name="Shield_Check"/> }}"#,
        &Context::new(),
    );
    assert_eq!(html.matches("<svg").count(), 2, "{html}");
    assert!(html.contains(r#"width="16""#), "{html}");
    assert!(
        !html.contains("<circle cx=\"12\" cy=\"12\" r=\"9\" fill"),
        "{html}"
    );
    let unknown = render(r#"{{ <kotbo.icon name="nimporte"/> }}"#, &Context::new());
    assert!(unknown.contains(r#"r="9""#), "{unknown}");
}

#[test]
fn les_donnees_des_graphiques_ne_cassent_pas_le_html() {
    let mut context = Context::new();
    context.insert("x", r#""><script>alert(1)</script>"#);
    let html = render(
        r#"{{ <kotbo.chart label="c" data={{"labels": [x], "datasets": [{"label": x, "data": [1]}]} }/> }}{{ <kotbo.time_series label="t" labels={[x]} main={ {"label": x, "values": [2]} }/> }}"#,
        &context,
    );
    assert!(!html.contains("<script>"), "{html}");
    assert!(html.contains("data-kotbo-series=\"{&quot;"), "{html}");
}

#[test]
fn les_listes_calculent_leurs_proportions() {
    let html = render(
        r#"{{ <kotbo.bar_list items={[{"label": "a", "value": 50}, {"label": "b", "value": 200}]}/> }}{{ <kotbo.share_bar segments={[{"label": "a", "value": 1, "color": "red"}, {"label": "b", "value": 3, "color": "blue"}]}/> }}{{ <kotbo.sparkline values={[1, 3, 2]}/> }}"#,
        &Context::new(),
    );
    assert!(html.contains("width: 25"), "{html}");
    assert!(html.contains("width: 100"), "{html}");
    assert!(html.contains(">75 %<"), "{html}");
    assert!(html.contains("<polyline"), "{html}");
}
