use tera::{Context, Tera};

fn render(source: &str, context: &Context) -> String {
    let mut tera = Tera::default();
    kotbo_ui_tera::register(&mut tera).unwrap();
    tera.add_raw_template("page.html", source).unwrap();
    tera.render("page.html", context).unwrap()
}

#[test]
fn les_messages_flash_et_les_libelles_sont_echappes() {
    let mut context = Context::new();
    context.insert("x", r#""><script>alert(1)</script>"#);
    let html = render(
        r#"{{ <kotbo.toast_container toasts={[{"message": x, "type": x}, {"message": "ok"}]}/> }}
{{ <kotbo.flash message={x}/> }}
{{ <kotbo.confirm_modal id="c" title={x} description={x} require_input={x} impacts={[x]} action={x}/> }}
{{ <kotbo.unsaved_changes_bar subtitle={x}/> }}
{{ <kotbo.inline_feedback error={x}/> }}
{{ <kotbo.skeleton style={x}/> }}
{{ <kotbo.refresh_button label={x}/> }}
{{ <kotbo.action_button label={x} title={x} data_x={x}/> }}"#,
        &context,
    );
    assert!(!html.contains("<script>"), "{html}");
    assert!(html.contains(r#"data-kotbo-flash="info""#), "{html}");
}

#[test]
fn la_confirmation_est_cachee_et_accessible() {
    let html = render(
        r#"{% <kotbo.confirm_modal id="del" variant="danger" require_input="SUPPRIMER" hx_post="/x"> %}<input type="hidden" name="csrf" value="t">{% </kotbo.confirm_modal> %}"#,
        &Context::new(),
    );
    for part in [
        r#"id="del" role="presentation" data-kotbo-confirm hidden"#,
        r#"aria-labelledby="del-title""#,
        r#"name="csrf""#,
        r#"hx-post="/x""#,
        " disabled>Confirmer",
    ] {
        assert!(html.contains(part), "{part}: {html}");
    }
    assert!(!html.contains("aria-describedby"), "{html}");
}

#[test]
fn le_focus_initial_depend_de_la_variante() {
    let danger = render(
        r#"{{ <kotbo.confirm_modal id="a" variant="danger"/> }}"#,
        &Context::new(),
    );
    assert!(danger.contains("data-kotbo-close data-autofocus>Annuler"));
    let default = render(r#"{{ <kotbo.confirm_modal id="a"/> }}"#, &Context::new());
    assert!(default.contains("data-autofocus>Confirmer"), "{default}");
}

#[test]
fn les_etats_et_squelettes() {
    let empty = render("{{ <kotbo.inline_feedback/> }}", &Context::new());
    assert!(empty.trim().is_empty(), "{empty}");
    let html = render(
        r#"{{ <kotbo.inline_feedback message="ok"/> }}{{ <kotbo.analytics_skeleton compact={true} rows={3}/> }}"#,
        &Context::new(),
    );
    assert!(html.contains("kotbo-inline-feedback--success"), "{html}");
    assert_eq!(html.matches("anx-skel-compact__row").count(), 3, "{html}");
    let page = render("{{ <kotbo.analytics_skeleton/> }}", &Context::new());
    assert_eq!(page.matches("anx-skel-card__top").count(), 4, "{page}");
}

#[test]
fn les_boutons_et_la_feuille_de_style() {
    let html = render(
        r#"{{ <kotbo.action_button label="Go" variant="muted" disabled={false}/> }}{{ <kotbo.refresh_button loading={true}/> }}"#,
        &Context::new(),
    );
    assert!(html.contains("btn-ghost"), "{html}");
    assert!(!html.contains(" disabled"), "{html}");
    assert!(html.contains(r#"aria-busy="true""#), "{html}");
    assert!(!html.contains(r#"r="9" fill"#), "{html}");
    for class in [
        ".kotbo-toast-container",
        ".confirm-modal__panel",
        ".unsaved-bar__btn",
        ".kotbo-inline-feedback",
        ".kotbo-skeleton",
        ".anx-skel-kpis",
        ".kotbo-refresh-btn",
    ] {
        assert!(kotbo_ui_tera::CSS.contains(class), "{class}");
    }
}

#[test]
fn toutes_les_icones_utilisees_existent() {
    let html = render(
        r#"{{ <kotbo.toast_container/> }}{{ <kotbo.confirm_modal id="a" impacts={["x"]}/> }}{{ <kotbo.confirm_modal id="b" variant="warning"/> }}{{ <kotbo.refresh_button/> }}"#,
        &Context::new(),
    );
    assert!(!html.contains(r#"r="9" fill"#), "{html}");
}
