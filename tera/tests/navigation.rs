use tera::{Context, Tera};

fn render(source: &str, context: &Context) -> String {
    let mut tera = Tera::default();
    kotbo_ui_tera::register(&mut tera).unwrap();
    tera.add_raw_template("page.html", source).unwrap();
    tera.render("page.html", context)
        .unwrap_or_else(|e| panic!("{e}"))
}

fn hostile() -> Context {
    let mut context = Context::new();
    context.insert("x", r#""><script>alert(1)</script>"#);
    context
}

#[test]
fn les_composants_de_navigation_echappent_leurs_donnees() {
    let html = render(
        r#"{{ <kotbo.menu label={x} text={x} items={[{"label": x, "description": x, "value": x}, {"label": x, "href": x}]}/> }}
{% <kotbo.adaptive_popover id="p" label={x}> %}{{ x }}{% </kotbo.adaptive_popover> %}
{{ <kotbo.breadcrumbs items={[{"label": x, "href": x}, {"label": x}]}/> }}
{{ <kotbo.breadcrumbs back={ {"label": x, "href": x} }/> }}
{% <kotbo.detail_sheet id="d" title={x} subtitle={x} banner_url={x}> %}{{ x }}{% </kotbo.detail_sheet> %}
{% <kotbo.list_group title={x} footer={x}> %}{{ <kotbo.list_row label={x} description={x} href={x} data_x={x}/> }}{% </kotbo.list_group> %}
{% <kotbo.settings_group title={x} description={x}> %}{{ <kotbo.settings_row label={x} label_for={x}/> }}{% </kotbo.settings_group> %}
{{ <kotbo.sliding_tabs label={x} value={x} name={x} options={[{"value": x, "label": x, "sub": x, "title": x}]}/> }}
{{ <kotbo.kotbo_mark alt={x} src={x} halo={true}/> }}"#,
        &hostile(),
    );
    assert!(!html.contains("<script>"), "{html}");
}

#[test]
fn la_coque_echappe_et_garde_les_anciens_appels() {
    let html = render(
        r#"{% <kotbo.shell brand={x} title={x} username={x} nav={[{"label": x, "href": x, "active": true, "badge": 3}]}> %}<b>corps</b>{% </kotbo.shell> %}"#,
        &hostile(),
    );
    assert!(!html.contains("<script>"), "{html}");
    for wanted in [
        "<b>corps</b>",
        "dash-nav-item--active",
        "dash-tabbar",
        "dash-popover-name",
    ] {
        assert!(html.contains(wanted), "{wanted}");
    }
    assert!(!html.contains("dash-theme-opt"), "{html}");
    assert!(!html.contains("data-kotbo-tabbar"), "{html}");
}

fn with_mobile() -> Context {
    let mut context = hostile();
    let x = r#""><script>alert(1)</script>"#;
    context.insert(
        "m",
        &serde_json::json!({
            "active": "a", "pinned": ["b"], "pinnable": true, "context": x,
            "back": {"label": x, "href": "/"}, "tabs": {"slots": 1},
            "groups": [
                {"id": "g", "label": x, "flat": true,
                 "items": [{"id": "a", "label": x, "href": "/", "keywords": [x]}]},
                {"id": "h", "label": "H", "items": [
                    {"id": "b", "label": "B", "badge": 120, "off": true},
                    {"id": "c", "label": "Secret", "hidden": true}
                ]}
            ]
        }),
    );
    context
}

#[test]
fn la_coque_complete_avec_telephone() {
    let html = render(
        r#"{% <kotbo.shell brand="K" title="T" username="A" theme="dark" logout_url="/logout" csrf={ {"name": "t", "value": x} }
 secondary_nav={[{"label": "Doc", "href": "https://example.org"}]}
 user_menu_links={[{"label": x, "href": "/me", "icon": "user"}]}
 nav={[{"label": "A", "href": "/"}]}
 mobile={m}> %}x{% </kotbo.shell> %}"#,
        &with_mobile(),
    );
    assert!(!html.contains("<script>"), "{html}");
    for wanted in [
        r#"data-kotbo-theme-set="dark""#,
        r#"action="/logout""#,
        r#"target="_blank""#,
        r#"id="kotbo-nav-sheet""#,
        r#"id="kotbo-tabs-sheet""#,
        r#"data-slots="1""#,
        "99+",
    ] {
        assert!(html.contains(wanted), "{wanted}");
    }
    assert!(!html.contains("Secret"), "{html}");
}

#[test]
fn la_barre_figee_na_pas_d_editeur() {
    let html = render(
        r#"{% <kotbo.shell brand="K" nav={[]} mobile={ {"tabs": false, "groups": []} }> %}x{% </kotbo.shell> %}"#,
        &Context::new(),
    );
    assert!(!html.contains("kotbo-tabs-sheet"), "{html}");
}

#[test]
fn les_fentes_capturees_restent_du_html() {
    let html = render(
        r#"{% set f %}<b>pied</b>{% endset %}{% <kotbo.bottom_sheet id="s" title="t" footer={f}> %}<i>c</i>{% </kotbo.bottom_sheet> %}{% <kotbo.list_row label="l"> %}<u>r</u>{% </kotbo.list_row> %}"#,
        &Context::new(),
    );
    for wanted in ["<b>pied</b>", "<i>c</i>", "<u>r</u>"] {
        assert!(html.contains(wanted), "{html}");
    }
}

#[test]
fn les_styles_de_navigation_sont_assembles_sans_fuite_generique() {
    let css = kotbo_ui_tera::CSS;
    for class in [
        ".kotbo-menu",
        ".sheet__panel",
        ".tabbar__tab",
        ".settings-row",
    ] {
        assert!(css.contains(class), "{class}");
    }
    for leak in ["\n  .dot {", "\n  .text,", "\n  .mark {"] {
        assert!(!css.contains(leak), "{leak}");
    }
}
