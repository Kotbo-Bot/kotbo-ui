// Configuration & i18n
export {
  configureKotboUi,
  resetKotboUiConfig,
  getKotboUiConfig,
  getMessages,
  getLocale,
  notifyUi,
  DEFAULT_MESSAGES,
  type KotboUiConfig,
  type KotboUiMessages,
} from './config.svelte.js';

// Primitives UI
export { default as Button } from './ui/Button.svelte';
export { default as Tabs, type TabItem } from './ui/Tabs.svelte';
export { default as FilterPills, type FilterOption } from './ui/FilterPills.svelte';
export { default as Callout } from './ui/Callout.svelte';
export { default as Field } from './ui/Field.svelte';
export { default as Menu, type MenuItem } from './ui/Menu.svelte';
export { default as StatTile } from './ui/StatTile.svelte';
export { default as SectionCard } from './ui/SectionCard.svelte';
export { default as SettingsRow } from './ui/SettingsRow.svelte';
export { default as SettingsGroup } from './ui/SettingsGroup.svelte';
export { default as ListGroup } from './ui/ListGroup.svelte';
export { default as ListRow } from './ui/ListRow.svelte';
export { default as Segmented } from './ui/Segmented.svelte';
export { default as ToggleSwitch } from './ui/ToggleSwitch.svelte';
export { default as Modal } from './ui/Modal.svelte';
export { default as EmptyState } from './ui/EmptyState.svelte';
export { default as SlidingTabs } from './ui/SlidingTabs.svelte';
export { default as DrillNav, type DrillNavCategory } from './ui/DrillNav.svelte';
export { default as Timeline, type TimelineItem } from './ui/Timeline.svelte';
export { default as BottomSheet } from './ui/BottomSheet.svelte';
export { default as AdaptivePopover } from './ui/AdaptivePopover.svelte';
export { default as KotboMark } from './ui/KotboMark.svelte';

// Essentiels & overlays
export { default as Skeleton } from './ui/Skeleton.svelte';
export { default as ConfirmModal } from './ui/ConfirmModal.svelte';
export { default as DetailSheet } from './ui/DetailSheet.svelte';
export { default as Toast } from './ui/Toast.svelte';
export { default as ToastContainer } from './ui/ToastContainer.svelte';
export { default as SearchableSelect, type SearchableOption } from './ui/SearchableSelect.svelte';
export { default as MultiSelect } from './ui/MultiSelect.svelte';
export {
  default as DashboardShell,
  type ShellNavItem,
  type ShellSecondaryItem,
  type ShellUserMenuLink,
  type ShellThemeMode,
} from './ui/DashboardShell.svelte';
export type {
  MobileShellConfig,
  MobileNavItem,
  MobileNavGroup,
  MobileTabsOptions,
  MobileShellBack,
} from './ui/mobile/types.js';
export { localStorageTabsStorage, type MobileTabsStorage } from './utils/mobileTabs.js';

// Formulaires & utilitaires
export { default as FormInput } from './ui/FormInput.svelte';
export { default as FormSelect } from './ui/FormSelect.svelte';
export { default as FormTextarea } from './ui/FormTextarea.svelte';
export { default as FormColorPicker } from './ui/FormColorPicker.svelte';
export { default as AmountRangeSlider } from './ui/AmountRangeSlider.svelte';
export { default as Breadcrumbs, type BreadcrumbItem } from './ui/Breadcrumbs.svelte';
export {
  default as Calendar,
  EVENT_TYPE_COLOR,
  CALENDAR_VIEWS,
  PHONE_VIEWS,
  type CalendarView,
  type CalendarEvent,
} from './ui/Calendar.svelte';
export { default as DateRangePicker } from './ui/DateRangePicker.svelte';
export type { DateRange, RangePreset } from './utils/dateRange.js';
export { default as UnsavedChangesBar } from './ui/UnsavedChangesBar.svelte';
export { default as ActionButton } from './ui/ActionButton.svelte';
export { default as RefreshButton } from './ui/RefreshButton.svelte';
export { default as InlineFeedback } from './ui/InlineFeedback.svelte';

// Icônes
export { default as Papicon } from './icons/Papicon.svelte';
export { iconAliases, fallbackIconName, toPapiconsName } from './icons/papicons.js';

// Actions, stores & utilitaires
export { portal } from './actions/portal.js';
export { dialogFocus, type DialogFocusOptions } from './actions/dialogFocus.js';
export { lockBodyScroll, unlockBodyScroll, scrollLock } from './actions/scrollLock.js';
export { tooltips } from './actions/tooltip.js';
export { floatingPanel, type FloatingPanelOptions } from './actions/floatingPanel.js';
export { toast, type Toast as ToastItem, type ToastType, type UndoableOptions } from './stores/toast.svelte.js';
export {
  UnsavedChangesStore,
  createUnsavedChangesStore,
  unsavedChanges,
  type SaveCallback,
  type ResetCallback,
  type UnsavedTrackFn,
} from './stores/unsavedChanges.svelte.js';
export { swipeable, swipeAxis, swipeTarget, type SwipeOptions } from './actions/swipeable.js';
export { swipeBack, backGesture, type SwipeBackOptions } from './actions/swipeBack.js';
export { magnet, sheetStyle, nextDetent, sheetClaims, type Detent } from './actions/sheetMagnet.js';
export { trackPointer } from './actions/trackPointer.js';
export { swipeDirection, dismisses } from './utils/gestures.js';
export { windowSize, isPhone, isTablet, isMobile, isTouch, prefersReducedMotion } from './stores/media.js';
export { BrandingStore, brandingStore, type BrandingInfo } from './stores/branding.svelte.js';
export { PausableTimers } from './utils/pausableTimers.js';
export { amountSteps, nearestStepIndex, orderedAmounts, shiftedRange } from './utils/amountScale.js';
export { layoutDay } from './utils/calendarLayout.js';
export { normalizeSearch, filterOptions, displayedText, type SelectOption } from './utils/searchableSelectModel.js';
