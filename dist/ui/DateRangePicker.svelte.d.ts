import { type DateRange, type RangePreset, type WeekStart } from '../utils/dateRange.js';
type Props = {
    value?: DateRange;
    min?: Date;
    max?: Date;
    presets?: RangePreset[];
    weekStartsOn?: WeekStart;
    onapply?: (range: {
        from: Date;
        to: Date;
    }) => void;
    oncancel?: () => void;
};
declare const DateRangePicker: import("svelte").Component<Props, {}, "value">;
type DateRangePicker = ReturnType<typeof DateRangePicker>;
export default DateRangePicker;
