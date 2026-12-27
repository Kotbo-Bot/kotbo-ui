use tera::{Context, Tera};

fn render(source: &str, context: &Context) -> String {
    let mut tera = Tera::default();
    kotbo_ui_tera::register(&mut tera).unwrap();
    tera.add_raw_template("page.html", source).unwrap();
    tera.render("page.html", context).unwrap()
}

#[test]
fn les_choix_soumettent_leur_valeur() {
    let html = render(
        r#"{{ <kotbo.segmented name="s" label="S" value="b" options={[{"value": "a", "label": "A"}, {"value": "b", "label": "B"}]}/> }}{{ <kotbo.filter_pills name="f" label="F" value="all" options={[{"value": "all", "label": "Tous", "count": 4}]}/> }}"#,
        &Context::new(),
    );
    assert!(html.contains(r#"name="s" value="b""#), "{html}");
    assert!(html.contains(r#"name="f" value="all""#), "{html}");
    assert!(
        html.contains(r#"aria-checked="true" tabindex="0""#),
        "{html}"
    );
    assert!(html.contains(r#"filter-pill__count">4<"#), "{html}");
}

#[test]
fn les_listes_refletent_la_selection() {
    let html = render(
        r##"{{ <kotbo.searchable_select name="c" value="2" options={[{"id": "1", "name": "un"}, {"id": "2", "name": "deux", "color": "#f00"}]}/> }}{{ <kotbo.multi_select name="r" values={["a", "c"]} options={[{"id": "a", "name": "Admin"}, {"id": "b", "name": "Bot"}, {"id": "c", "name": "Cadre"}]}/> }}"##,
        &Context::new(),
    );
    assert!(html.contains(r#"value="deux""#), "{html}");
    assert!(html.contains("kotbo-sselect__input--adorned"), "{html}");
    assert!(html.contains(r#"name="c" value="2""#), "{html}");
    assert_eq!(
        html.matches(r#"type="hidden" name="r""#).count(),
        2,
        "{html}"
    );
    assert!(html.contains(r#"aria-label="Retirer Admin""#), "{html}");
    assert!(!html.contains("Retirer Bot"), "{html}");
}

#[test]
fn les_champs_composes_ont_leurs_valeurs_cachees() {
    let html = render(
        r##"{{ <kotbo.color_picker name="color" value="#57F287"/> }}{{ <kotbo.amount_range range_min={1} range_max={1000} min={10} max={500}/> }}{{ <kotbo.date_range_picker name="p" from="2026-01-01" to="2026-01-31"/> }}"##,
        &Context::new(),
    );
    for expected in [
        r##"name="color" value="#57F287""##,
        r#"name="min" value="10""#,
        r#"name="max" value="500""#,
        r#"name="p_from" value="2026-01-01""#,
        r#"name="p_to" value="2026-01-31""#,
    ] {
        assert!(html.contains(expected), "{expected}\n{html}");
    }
}

#[test]
fn les_donnees_des_formulaires_sont_echappees() {
    let mut context = Context::new();
    context.insert("x", r#""'><script>alert(1)</script>"#);
    let html = render(
        r#"{{ <kotbo.segmented name="s" label={x} value={x} options={[{"value": x, "label": x, "title": x}]}/> }}
{{ <kotbo.filter_pills label={x} options={[{"value": x, "label": x, "count": x}]}/> }}
{{ <kotbo.searchable_select name="c" label={x} placeholder={x} value={x} creatable={true} options={[{"id": x, "name": x, "color": x, "icon": x}]}/> }}
{{ <kotbo.multi_select name="r" label={x} values={[x]} options={[{"id": x, "name": x}]}/> }}
{{ <kotbo.color_picker name="k" value={x} label={x} presets={[x]}/> }}
{{ <kotbo.date_range_picker name="p" from={x} to={x} placeholder={x} labels={ {"title": x} }/> }}
{{ <kotbo.calendar date={x} events={[{"id": x, "title": x, "start": x, "type": x}]} views={[{"value": x, "label": x}]}/> }}"#,
        &context,
    );
    assert!(!html.contains("<script>"), "{html}");
}

#[test]
fn les_styles_des_formulaires_sont_inclus() {
    for class in [
        ".cal-month-grid",
        ".drp-presets",
        ".kotbo-sselect__menu",
        ".kotbo-mselect__box",
        ".kotbo-color-pad",
        ".amount-range__band",
        ".segmented__option",
        ".filter-pill",
    ] {
        assert!(kotbo_ui_tera::CSS.contains(class), "{class}");
    }
}
