import * as Popover from "@radix-ui/react-popover";
import { useId, useRef } from "react";

import { useTheme } from "../../../theme/ThemeContext.js";
import HeaderIcon from "../../Header/HeaderIcon.jsx";
import iconCss from "../../Header/HeaderIconButton.module.css";
import css from "./ThemeSwitcher.module.css";

const options = [
  { value: "system", label: "System", description: "Follow your device" },
  { value: "light", label: "Light", description: "A brighter appearance" },
  { value: "dark", label: "Dark", description: "Easy on the eyes" },
  {
    value: "schedule",
    label: "Scheduled",
    description: "Light from 07:00 to 19:00",
  },
];

export default function ThemeSwitcher() {
  const { preference, resolvedTheme, setPreference } = useTheme();
  const selectedOptionRef = useRef(null);
  const radioGroupId = useId();
  const selected = options.find((option) => option.value === preference);

  return (
    <Popover.Root>
      <Popover.Trigger asChild>
        <button
          type="button"
          className={iconCss.button}
          aria-label={`Appearance: ${selected.label}, ${resolvedTheme} theme`}
          title="Change appearance"
        >
          <HeaderIcon name={preference} />
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          className={css.panel}
          align="end"
          sideOffset={12}
          collisionPadding={16}
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            selectedOptionRef.current?.focus();
          }}
        >
          <fieldset className={css.options}>
            <Popover.Title asChild>
              <legend className={css.title}>Appearance</legend>
            </Popover.Title>
            {options.map((option) => (
              <label key={option.value} className={css.option}>
                <input
                  type="radio"
                  name={`${radioGroupId}-theme`}
                  ref={preference === option.value ? selectedOptionRef : undefined}
                  value={option.value}
                  checked={preference === option.value}
                  onChange={() => setPreference(option.value)}
                />
                <span className={css.optionIcon}>
                  <HeaderIcon name={option.value} />
                </span>
                <span className={css.optionText}>
                  <span className={css.label}>{option.label}</span>
                  <span className={css.description}>{option.description}</span>
                </span>
                <span className={css.check} aria-hidden="true">
                  ✓
                </span>
              </label>
            ))}
          </fieldset>
          <Popover.Description className={css.note}>Scheduled times use your local time.</Popover.Description>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
