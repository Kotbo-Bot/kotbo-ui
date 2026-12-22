<script lang="ts">
  // Une seule pièce du showcase à la fois (?p=...), pour l'embarquer en petits morceaux dans une page.
  import {
    ActionButton, AmountRangeSlider, BottomSheet, Button, Calendar, Callout, ConfirmModal, DateRangePicker, DetailSheet, EmptyState,
    Field, FilterPills, FormColorPicker, FormInput, FormSelect, FormTextarea, InlineFeedback, KotboMark, ListGroup,
    ListRow, Menu, Modal, MultiSelect, RefreshButton, SearchableSelect, SectionCard, Segmented,
    SettingsGroup, SettingsRow, Skeleton, SlidingTabs, StatTile, ToastContainer, ToggleSwitch, toast,
    type CalendarEvent, type CalendarView
  } from '#lib';
  import {
    AnalyticsChartCard, AnalyticsSkeleton, BarList, CohortTable, KpiTile, ShareBar, Sparkline, TopList,
    TrendChart, SERIES, fmtNumber
  } from '#lib/analytics';

  const { piece }: { piece: string } = $props();

  // Boutons
  let filterVal = $state('all');
  // Mobile
  let slide = $state('jour');
  // eslint-disable-next-line no-useless-assignment -- lu et écrit seulement dans le gabarit
  let sheetOpen = $state(false);
  // Listes
  let density = $state('compact');
  // Paramètres
  let autoDetect = $state(true);
  let notify = $state(false);
  // Analytics
  const dates = Array.from({ length: 14 }, (_, i) => new Date(Date.UTC(2026, 10, 14 + i)).toISOString().slice(0, 10));
  const labels = dates.map((d) => d.slice(5));
  let activeMetric = $state('messages');
  let period = $state('day');
  let compare = $state(true);
  const metrics = [
    {
      id: 'messages', label: 'Messages analysés', value: '24 890', delta: 14.2,
      spark: [1240, 1420, 1380, 1590, 1710, 1680, 1890, 2010, 1940, 2120, 2240, 2190, 2380, 2510],
      values: [1240, 1420, 1380, 1590, 1710, 1680, 1890, 2010, 1940, 2120, 2240, 2190, 2380, 2510],
      previousValues: [1100, 1180, 1210, 1320, 1400, 1390, 1510, 1600, 1580, 1710, 1780, 1790, 1850, 1920],
      color: 'var(--series-1)', aggregate: 'sum' as const, format: (v: number) => `${fmtNumber(v)} msg`
    },
    {
      id: 'accuracy', label: 'Précision IA', value: '96,4 %', delta: 1.8,
      spark: [94.1, 94.5, 94.3, 95.0, 95.2, 95.5, 95.8, 95.6, 96.0, 96.1, 96.3, 96.2, 96.5, 96.4],
      values: [94.1, 94.5, 94.3, 95.0, 95.2, 95.5, 95.8, 95.6, 96.0, 96.1, 96.3, 96.2, 96.5, 96.4],
      previousValues: [92.8, 93.1, 93.0, 93.4, 93.8, 94.0, 94.1, 94.2, 94.5, 94.4, 94.6, 94.7, 94.8, 94.6],
      color: 'var(--series-3)', aggregate: 'avg' as const, format: (v: number) => `${v.toFixed(1)} %`
    },
    {
      id: 'toxicity', label: 'Taux de toxicité', value: '2,1 %', delta: -0.7, invert: true,
      spark: [3.2, 3.0, 2.9, 2.8, 2.7, 2.6, 2.5, 2.4, 2.4, 2.3, 2.2, 2.2, 2.1, 2.1],
      values: [3.2, 3.0, 2.9, 2.8, 2.7, 2.6, 2.5, 2.4, 2.4, 2.3, 2.2, 2.2, 2.1, 2.1],
      previousValues: [3.5, 3.4, 3.3, 3.2, 3.1, 3.1, 3.0, 2.9, 2.9, 2.8, 2.8, 2.8, 2.8, 2.8],
      color: 'var(--series-8)', aggregate: 'avg' as const, format: (v: number) => `${v.toFixed(1)} %`
    }
  ];
  // Champs
  let inputVal = $state('Salon principal');
  let selectVal = $state('fr');
  let textareaVal = $state('Message de bienvenue personnalisé');
  let colorVal = $state('#1f8f4e');
  let singleSelect = $state<string | null>('general');
  let multiSelect = $state<string[]>(['mod', 'events']);
  let rangeMin = $state(50);
  let rangeMax = $state(500);
  // Overlays
  let modalOpen = $state(false);
  let confirmOpen = $state(false);
  // eslint-disable-next-line no-useless-assignment -- lu et écrit seulement dans le gabarit
  let sheetOpen = $state(false);
  let sheetTab = $state('overview');
  // Calendrier
  let calView = $state<CalendarView>('week');
  let calDate = $state(new Date());
  let range = $state<{ from: Date | null; to: Date | null }>({ from: null, to: null });
  const at = (h: number, m = 0) => new Date(new Date().setHours(h, m, 0, 0));
  const calEvents: CalendarEvent[] = [
    { id: '1', title: 'Réunion équipe modération', start: at(10), end: at(11, 30), type: 'meeting', staffName: 'Nathan' },
    { id: '2', title: 'Revue Analytics v3', start: at(14), end: at(15), type: 'task', staffName: 'Kotbo' }
  ];
</script>

<main class="demo">
  {#if piece === 'boutons'}
    <div class="stack">
      <div class="row">
        <Button variant="primary" icon="plus" onclick={() => toast.success('Action principale')}>Action principale</Button>
        <Button variant="secondary" icon="settings">Secondaire</Button>
        <Button variant="ghost">Discret</Button>
        <Button variant="danger" icon="trash">Supprimer</Button>
      </div>
      <div class="row">
        <Button variant="primary" loading>Chargement</Button>
        <Button variant="primary" disabled disabledReason="Choisis d'abord une option">Désactivé, avec raison</Button>
        <ActionButton variant="neutral" label="ActionButton" />
        <RefreshButton onclick={() => toast.info('Rafraîchi !')} />
        <Menu
          label="Actions"
          items={[
            { label: 'Dupliquer', description: 'Crée une copie', icon: 'copy', onselect: () => toast.info('Copié') },
            { label: 'Archiver', icon: 'archive', onselect: () => toast.warning('Archivé') }
          ]}
        />
      </div>
      <FilterPills
        label="Filtre"
        value={filterVal}
        onchange={(v) => (filterVal = v)}
        options={[
          { value: 'all', label: 'Tous', count: 42 },
          { value: 'active', label: 'Actifs', count: 18 },
          { value: 'archived', label: 'Archives', count: 24 }
        ]}
      />
      <div class="grid2">
        <Callout variant="info" title="Information">Module prêt à être configuré.</Callout>
        <Callout variant="warning" title="Attention">Vérifiez les permissions avant publication.</Callout>
      </div>
    </div>
  {:else if piece === 'listes'}
    <div class="stack">
      <div class="grid3">
        <StatTile icon="users" variant="primary" value="1 284" label="Membres vérifiés" />
        <StatTile icon="check-circle" variant="success" value="99,4 %" label="Disponibilité" />
        <StatTile icon="alert-triangle" variant="danger" value="12" label="Alertes actives" />
      </div>
      <ListGroup title="Équipe" footer="Toute la ligne est cliquable.">
        <ListRow icon="user" label="Nathan" description="Modérateur · en ligne" onclick={() => toast.info('Profil de Nathan')} />
        <ListRow icon="user" label="Victor" description="Développeur · absent" onclick={() => toast.info('Profil de Victor')} />
        <ListRow icon="activity" label="Densité" stacked>
          <Segmented label="Densité" value={density} onchange={(v) => (density = v)} options={[{ value: 'compact', label: 'Compacte' }, { value: 'large', label: 'Aérée' }]} />
        </ListRow>
      </ListGroup>
    </div>
  {:else if piece === 'mobile'}
    <div class="stack">
      <SectionCard title="KotboMark">
        <div style="display:flex;gap:2rem;align-items:center;padding:1rem">
          <KotboMark size={48} src="/favicon.svg" />
          <KotboMark size={64} halo src="/favicon.svg" />
        </div>
      </SectionCard>
      <SectionCard title="SlidingTabs">
        <SlidingTabs label="Vue" value={slide} onchange={(v) => (slide = v)} stretch options={[
          { value: 'jour', label: 'Jour', now: true },
          { value: 'semaine', label: 'Semaine', dot: true },
          { value: 'mois', label: 'Mois' }
        ]} />
      </SectionCard>
      <SectionCard title="BottomSheet">
        <Button onclick={() => (sheetOpen = true)}>Ouvrir la feuille</Button>
      </SectionCard>
      <BottomSheet open={sheetOpen} title="Filtres" subtitle="Tire vers le bas pour fermer" start="half" onclose={() => (sheetOpen = false)}>
        {#each Array.from({ length: 12 }, (_, i) => i + 1) as n (n)}
          <p style="padding:0.75rem 0">Ligne {n}</p>
        {/each}
      </BottomSheet>
    </div>
  {:else if piece === 'parametres'}
    <SettingsGroup title="Paramètres" description="SettingsGroup, SettingsRow et ToggleSwitch">
      <SectionCard flush>
        <SettingsRow label="Détection automatique" description="Analyse les messages en temps réel." labelFor="sw-auto">
          <ToggleSwitch id="sw-auto" checked={autoDetect} onToggle={(v) => (autoDetect = v)} />
        </SettingsRow>
        <SettingsRow label="Alertes par message privé" description="Prévient quand une demande est validée." labelFor="sw-notify">
          <ToggleSwitch id="sw-notify" checked={notify} onToggle={(v) => (notify = v)} />
        </SettingsRow>
      </SectionCard>
    </SettingsGroup>
  {:else if piece === 'analytics'}
    <AnalyticsChartCard
      {metrics}
      bind:active={activeMetric}
      {labels}
      periodOptions={[{ value: 'day', label: 'Jour (14j)' }, { value: 'week', label: 'Semaine' }, { value: 'month', label: 'Mois' }]}
      {period}
      onPeriodChange={(p: string) => (period = p)}
      {compare}
      onToggleCompare={() => (compare = !compare)}
    />
  {:else if piece === 'analytics-compact'}
    <div class="stack">
      <div class="grid3">
        <KpiTile label="Utilisateurs actifs" value="3 412" delta={8.4} compare />
        <KpiTile label="Temps de réponse" value="142 ms" delta={-12.5} invert compare />
        <KpiTile label="Rétention" value="78,2 pts" delta={3.1} unit="pts" compare />
      </div>
      <div class="grid2">
        <SectionCard title="BarList et ShareBar" description="Répartition proportionnelle">
          <div class="stack-sm">
            <ShareBar
              segments={[
                { id: 'text', label: 'Messages texte', value: 6420, color: SERIES[0] },
                { id: 'voice', label: 'Vocal', value: 2150, color: SERIES[2] },
                { id: 'cmd', label: 'Commandes', value: 980, color: SERIES[3] }
              ]}
              showCounts
            />
            <BarList
              items={[
                { id: 'g', label: '#général', value: 4210, sub: '128 membres' },
                { id: 'a', label: '#entraide', value: 2840, sub: '74 membres' },
                { id: 'm', label: '#médias', value: 1120, sub: '39 membres' }
              ]}
            />
          </div>
        </SectionCard>
        <TopList
          title="Top salons"
          description="Activité sur la période"
          icon="hash"
          entityLabel="Salon"
          items={[
            { id: '1', name: '#général', value: 4210, previous: 3820, spark: [12, 18, 15, 22, 26] },
            { id: '2', name: '#entraide', value: 2840, previous: 2910, spark: [14, 13, 16, 15, 14] },
            { id: '3', name: '#annonces', value: 980, previous: 740, spark: [4, 6, 5, 9, 11] }
          ]}
          total={8030}
          prevTotal={7470}
          compare
        />
      </div>
      <div class="grid2">
        <SectionCard title="TrendChart et Sparkline">
          <div class="stack-sm">
            <div class="row"><span>Tendance rapide :</span><Sparkline values={[4, 9, 7, 14, 12, 19, 24]} width={120} height={28} /></div>
            <TrendChart
              dates={dates.slice(0, 7)}
              values={[120, 145, 132, 180, 165, 210, 195]}
              previous={[100, 110, 125, 130, 140, 155, 160]}
              label="Messages"
              previousLabel="Semaine préc."
              compare
            />
          </div>
        </SectionCard>
        <CohortTable
          title="Rétention hebdomadaire"
          description="Part des nouveaux membres encore actifs"
          weeks={4}
          cohorts={[
            { week: '2026-10-05', size: 120, retention: [100, 62, 48, 41] },
            { week: '2026-10-12', size: 95, retention: [100, 68, 52, null] },
            { week: '2026-10-19', size: 140, retention: [100, 71, null, null] }
          ]}
        />
      </div>
      <SectionCard title="AnalyticsSkeleton (compact)"><AnalyticsSkeleton compact rows={3} /></SectionCard>
    </div>
  {:else if piece === 'champs'}
    <SectionCard title="Champs et sélecteurs" icon="sliders">
      <div class="grid2">
        <Field label="Nom du salon" hint="Affiché dans les journaux">
          {#snippet children(id, describedBy)}<FormInput {id} aria-describedby={describedBy} bind:value={inputVal} />{/snippet}
        </Field>
        <Field label="Langue">
          {#snippet children(id, describedBy)}
            <FormSelect {id} aria-describedby={describedBy} bind:value={selectVal}>
              <option value="fr">Français</option>
              <option value="en">English</option>
            </FormSelect>
          {/snippet}
        </Field>
        <Field label="SearchableSelect">
          {#snippet children(id, describedBy)}
            <SearchableSelect
              {id}
              {describedBy}
              bind:value={singleSelect}
              options={[
                { id: 'general', name: 'Général', icon: 'hash' },
                { id: 'support', name: 'Support', color: '#1baf7a' },
                { id: 'logs', name: 'Logs IA', color: '#2a78d6' }
              ]}
            />
          {/snippet}
        </Field>
        <Field label="MultiSelect">
          {#snippet children(id, describedBy)}
            <MultiSelect
              {id}
              {describedBy}
              bind:values={multiSelect}
              options={[{ id: 'mod', name: 'Modération' }, { id: 'events', name: 'Événements' }, { id: 'vip', name: 'VIP' }]}
            />
          {/snippet}
        </Field>
        <Field label="Couleur"><FormColorPicker bind:value={colorVal} /></Field>
        <Field label="Fourchette ({rangeMin} – {rangeMax})">
          <AmountRangeSlider range={{ min: 10, max: 1000 }} bind:min={rangeMin} bind:max={rangeMax} labelMin="Minimum" labelMax="Maximum" labelRange="Fourchette" />
        </Field>
      </div>
      <div class="stack-sm" style="margin-top: 1rem;">
        <Field label="Description">
          {#snippet children(id, describedBy)}<FormTextarea {id} aria-describedby={describedBy} bind:value={textareaVal} rows={2} />{/snippet}
        </Field>
        <InlineFeedback message="Saisie valide" />
      </div>
    </SectionCard>
  {:else if piece === 'overlays'}
    <div class="stack" style="min-height: 440px;">
      <div class="row">
        <Button variant="secondary" onclick={() => (modalOpen = true)}>Ouvrir Modal</Button>
        <Button variant="danger" onclick={() => (confirmOpen = true)}>Ouvrir ConfirmModal</Button>
        <Button variant="secondary" onclick={() => (sheetOpen = true)}>Ouvrir DetailSheet</Button>
        <Button variant="primary" icon="bell" onclick={() => toast.success('Toast de démonstration affiché !')}>Tester Toast</Button>
      </div>
      <Skeleton width="100%" height="1.25rem" />
      <EmptyState title="Aucun élément sélectionné" description="Ouvre une modale, une fiche ou un toast avec les boutons ci-dessus." reason="instruction" />
    </div>
  {:else if piece === 'calendrier'}
    <SectionCard title="Agenda" flush>
      <div style="height: 480px;">
        <Calendar
          bind:view={calView}
          bind:currentDate={calDate}
          events={calEvents}
          onRangeChange={() => {}}
          onEventClick={(ev) => toast.info(ev.title)}
          onSlotSelect={(start) => toast.info(`Créneau : ${start.toLocaleTimeString()}`)}
        />
      </div>
    </SectionCard>
  {:else if piece === 'plage-dates'}
    <SectionCard title="Sélecteur de plage de dates">
      <div class="stack">
        <div class="surface" style="width: fit-content; max-width: 100%; border: 1px solid var(--color-outline-variant, var(--outline-variant)); border-radius: 1rem;">
          <DateRangePicker
            bind:value={range}
            max={new Date()}
            onapply={(r) => toast.success(`${r.from.toLocaleDateString()} → ${r.to.toLocaleDateString()}`)}
            oncancel={() => toast.info('Annulé')}
          />
        </div>
        <p style="margin:0;">Valeur liée : {range.from?.toLocaleDateString() ?? '—'} → {range.to?.toLocaleDateString() ?? '—'}</p>
      </div>
    </SectionCard>
  {/if}
</main>

<Modal bind:open={modalOpen} title="Exemple de modale" subtitle="Focus piégé et fermeture par Échap">
  <p style="margin:0;">Contenu de la fenêtre modale autonome @kotbo/ui.</p>
  {#snippet footer()}
    <div style="display:flex;justify-content:flex-end;gap:0.5rem;">
      <Button variant="ghost" onclick={() => (modalOpen = false)}>Fermer</Button>
      <Button variant="primary" onclick={() => (modalOpen = false)}>Valider</Button>
    </div>
  {/snippet}
</Modal>

<ConfirmModal
  bind:open={confirmOpen}
  variant="danger"
  title="Confirmer la suppression ?"
  description="Cette action est irréversible."
  impacts={['Supprime les statistiques associées']}
  onConfirm={() => toast.success('Confirmé !')}
/>

<DetailSheet
  open={sheetOpen}
  onClose={() => (sheetOpen = false)}
  icon="layers"
  title="Fiche détaillée"
  subtitle="Démonstration DetailSheet"
  tabs={[{ id: 'overview', label: 'Vue générale' }, { id: 'history', label: 'Historique', badge: 4 }]}
  active={sheetTab}
  onchange={(t) => (sheetTab = t)}
>
  <p>Onglet actif : <strong>{sheetTab}</strong></p>
</DetailSheet>

<ToastContainer />

<style>
  .demo { padding: 0.75rem; }
  .stack { display: flex; flex-direction: column; gap: 1rem; }
  .stack-sm { display: flex; flex-direction: column; gap: 0.75rem; }
  .row { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem; }
  .grid2 { display: grid; gap: 1rem; grid-template-columns: repeat(auto-fit, minmax(16rem, 1fr)); }
  .grid3 { display: grid; gap: 1rem; grid-template-columns: repeat(auto-fit, minmax(10rem, 1fr)); }
</style>
