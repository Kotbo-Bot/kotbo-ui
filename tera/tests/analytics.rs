use tera::{Context, Tera};

fn render(source: &str, context: &Context) -> String {
    let mut tera = Tera::default();
    kotbo_ui_tera::register(&mut tera).unwrap();
    tera.add_raw_template("page.html", source).unwrap();
    tera.render("page.html", context).unwrap()
}

fn plain(source: &str) -> String {
    render(source, &Context::new())
}

#[test]
fn les_nombres_et_les_ecarts_sont_a_la_francaise() {
    let html = plain(
        r#"{{ <kotbo.number value={1234567}/> }}|{{ <kotbo.number value={-1500.25}/> }}|{{ <kotbo.number value={999}/> }}|{{ <kotbo.delta value={12.34}/> }}|{{ <kotbo.delta value={-3} unit="pts"/> }}|{{ <kotbo.delta value={0.01}/> }}|{{ <kotbo.delta value={none}/> }}"#,
    );
    assert_eq!(
        html,
        "1\u{202f}234\u{202f}567|−1\u{202f}500,3|999|+12,3 %|−3 pts|=|nouveau"
    );
}

#[test]
fn la_tuile_juge_l_ecart_selon_son_sens() {
    let up = plain(r#"{{ <kotbo.kpi_tile label="a" value="1" delta={5} compare={true}/> }}"#);
    assert!(up.contains("kpi-tile__delta--up"), "{up}");
    let inverted = plain(
        r#"{{ <kotbo.kpi_tile label="a" value="1" delta={5} compare={true} invert={true}/> }}"#,
    );
    assert!(inverted.contains("kpi-tile__delta--down"), "{inverted}");
    let new = plain(r#"{{ <kotbo.kpi_tile label="a" value="1" delta={none} compare={true}/> }}"#);
    assert!(new.contains("nouveau"), "{new}");
    let without = plain(r#"{{ <kotbo.kpi_tile label="a" value="1" compare={true}/> }}"#);
    assert!(!without.contains("kpi-tile__delta"), "{without}");
}

#[test]
fn les_onglets_de_mesures_sont_un_groupe_radio() {
    let html = plain(
        r#"{{ <kotbo.metric_tabs metrics={[{"id": "a", "label": "A", "value": "1", "delta": none, "spark": [1, 2]}, {"id": "b", "label": "B", "value": "2", "previous": "1"}]} active="b"/> }}"#,
    );
    assert!(html.contains(r#"role="radiogroup""#), "{html}");
    assert!(
        html.contains(r#"aria-checked="true" tabindex="0""#),
        "{html}"
    );
    assert!(html.contains("<polyline"), "{html}");
    assert!(html.contains("Période précédente : 1"), "{html}");
    assert!(html.contains("nouveau"), "{html}");
}

#[test]
fn le_classement_pagine_et_echappe() {
    let mut context = Context::new();
    context.insert("x", r#""><script>alert(1)</script>"#);
    let html = render(
        r#"{% set rows = [{"id": x, "name": x, "value": i, "spark": [1, i]} for i in range(end=60)] %}{{ <kotbo.top_list id="t" title={x} items={rows} selectable={true} exportable={true} total={1500} compare={true}/> }}"#,
        &context,
    );
    assert!(!html.contains("<script>"), "{html}");
    assert!(html.contains("1 / 2"), "{html}");
    assert!(html.contains("Total : 1\u{202f}500"), "{html}");
    assert!(html.contains(r#"id="t-full""#), "{html}");
    let empty = plain(r#"{{ <kotbo.top_list id="t" title="T" items={[]}/> }}"#);
    assert!(empty.contains("Aucune donnée"), "{empty}");
    assert!(!empty.contains("kotbo-modal"), "{empty}");
}

#[test]
fn les_cohortes_font_une_moyenne_ponderee() {
    let html = plain(
        r#"{{ <kotbo.cohort_table title="C" weeks={2} cohorts={[{"week": "2026-02-02", "size": 10, "retention": [100, 50]}, {"week": "2026-08-10", "size": 30, "retention": [100, none]}, {"week": "2026-08-17", "size": 0, "retention": [0]}]}/> }}"#,
    );
    assert!(html.contains("2 févr."), "{html}");
    assert!(html.contains("10 août"), "{html}");
    assert!(html.contains(">100 %<"), "{html}");
    assert!(html.contains(">50 %<"), "{html}");
    assert!(html.contains("color-on-primary"), "{html}");
}

#[test]
fn le_graphique_de_tendance_compare_a_la_periode_precedente() {
    let html = plain(
        r#"{{ <kotbo.trend_chart label="Messages" dates={["2026-03-01"]} values={[4]} previous={[9]} compare={true}/> }}"#,
    );
    assert!(html.contains(">1 mars<"), "{html}");
    assert!(html.contains("<td>9</td>"), "{html}");
    let alone = plain(
        r#"{{ <kotbo.trend_chart label="Messages" dates={["2026-03-01"]} values={[4]} previous={[9]}/> }}"#,
    );
    assert!(!alone.contains("<td>9</td>"), "{alone}");
}

#[test]
fn la_serie_temporelle_porte_ses_reperes() {
    let html = plain(
        r#"{{ <kotbo.time_series label="t" labels={["a", "b"]} main={ {"label": "m", "values": [1, none]} } markers={[{"index": 1, "tone": "up", "text": "Annonce"}]}/> }}"#,
    );
    assert!(html.contains("&quot;markers&quot;:[{"), "{html}");
    assert!(html.contains("Repères"), "{html}");
    assert!(html.contains("<td></td><td>Annonce </td>"), "{html}");
}

#[test]
fn la_carte_graphique_transporte_ses_donnees_sans_casser_le_html() {
    let mut context = Context::new();
    context.insert("x", r#""><script>alert(1)</script>"#);
    let html = render(
        r#"{% <kotbo.analytics_chart_card labels={[x]} metrics={[{"id": "a", "label": x, "value": x, "values": [1]}]} comparable={true} period_options={[{"value": x, "label": x}]} facts={[{"label": x, "value": x, "tone": "success"}]} table_headers={[x]} table_rows={[{"label": x, "cells": [x]}]}> %}<i data-kotbo-view="m">carte</i>{% </kotbo.analytics_chart_card> %}{{ <kotbo.analytics_chart_card labels={["j"]} metrics={[{"id": "a", "label": "A", "value": "1", "values": [1]}]}/> }}"#,
        &context,
    );
    assert!(!html.contains("<script>"), "{html}");
    assert!(html.contains("data-kotbo-card=\"{&quot;"), "{html}");
    assert!(
        html.contains("<i data-kotbo-view=\"m\">carte</i>"),
        "{html}"
    );
    assert!(html.contains("facts__val--success"), "{html}");
}

#[test]
fn les_styles_d_analyse_sont_assembles() {
    let css = kotbo_ui_tera::CSS;
    for class in [
        ".kpi-tile",
        ".top-row-wrap",
        ".cohort__cell",
        ".metric-tab",
        ".chart-card",
    ] {
        assert!(css.contains(class), "{class}");
    }
}
