//! Assemble `kotbo.css` à partir des sources de `@kotbo/ui` : le style n'existe qu'à un endroit.
use std::{env, fs, path::Path};

const SHEETS: &[&str] = &["styles/tokens.css", "styles/components.css"];
const SCOPED: &[&str] = &[
    "ui/SectionCard.svelte",
    "ui/FormInput.svelte",
    "ui/FormSelect.svelte",
    "ui/Modal.svelte",
    "ui/StatTile.svelte",
    "ui/ToggleSwitch.svelte",
    "ui/EmptyState.svelte",
    "ui/DashboardShell.svelte",
    "analytics/Chart.svelte",
    "analytics/BarList.svelte",
    "analytics/ShareBar.svelte",
    "analytics/Sparkline.svelte",
];

fn main() {
    let lib = Path::new("../src/lib");
    // Les applications Svelte reçoivent ce réglage de Tailwind ; ici la feuille doit se suffire.
    let mut css = String::from("*, *::before, *::after { box-sizing: border-box; }\n");
    // Chaque groupe de composants déclare ses styles dans `css/<groupe>.txt`.
    let mut groups = String::new();
    for group in ["forms", "feedback", "navigation", "analytics"] {
        let list = format!("css/{group}.txt");
        println!("cargo:rerun-if-changed={list}");
        groups.push_str(&fs::read_to_string(&list).unwrap_or_else(|e| panic!("{list}: {e}")));
        groups.push('\n');
    }
    let listed = groups
        .lines()
        .map(str::trim)
        .filter(|l| !l.is_empty() && !l.starts_with('#') && !SCOPED.contains(l));
    for file in SHEETS.iter().chain(SCOPED).copied().chain(listed) {
        let path = lib.join(file);
        println!("cargo:rerun-if-changed={}", path.display());
        let source = fs::read_to_string(&path).unwrap_or_else(|e| panic!("{file}: {e}"));
        if file.ends_with(".css") {
            css.push_str(&source);
            continue;
        }
        let style = source
            .split_once("<style>")
            .and_then(|(_, rest)| rest.split_once("</style>"))
            .unwrap_or_else(|| panic!("{file}: bloc <style> introuvable"))
            .0;
        css.push_str(&format!("\n/* {file} */\n{}", unwrap_global(style)));
    }
    let out = env::var("OUT_DIR").unwrap();
    css.push_str(
        "\n.kotbo-modal[hidden], [role=\"tabpanel\"][hidden] { display: none !important; }\n",
    );
    fs::write(Path::new(&out).join("kotbo.css"), css).unwrap();
}

/// `:global(sélecteur)` n'a de sens que pour Svelte : on garde le sélecteur seul.
fn unwrap_global(mut css: &str) -> String {
    let mut out = String::new();
    while let Some(start) = css.find(":global(") {
        out.push_str(&css[..start]);
        css = &css[start + ":global(".len()..];
        let mut depth = 1;
        let end = css
            .char_indices()
            .find(|&(_, c)| {
                depth += match c {
                    '(' => 1,
                    ')' => -1,
                    _ => 0,
                };
                depth == 0
            })
            .expect(":global( non fermé")
            .0;
        out.push_str(&css[..end]);
        css = &css[end + 1..];
    }
    out.push_str(css);
    out
}
