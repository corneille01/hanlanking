import { Children, useState } from "react";
import { SingleSelectSheet } from "@/components/forms/SingleSelectSheet";
import { useIsNativeApp } from "@/lib/nativeApp";

/**
 * Sur le site : un <select> ordinaire. Dans l'application installée : la même
 * liste dans une feuille du bas. Mêmes propriétés et mêmes <option> qu'un select.
 */
export function AppSelect({ children, value, defaultValue, onChange, name, disabled, ...props }) {
  const native = useIsNativeApp();
  const [own, setOwn] = useState(defaultValue ?? "");

  if (!native) {
    return (
      <select {...{ value, defaultValue, onChange, name, disabled }} {...props}>
        {children}
      </select>
    );
  }

  const options = Children.toArray(children).map((option) => ({
    value: String(option.props.value ?? [].concat(option.props.children).join("")),
    label: [].concat(option.props.children).join(""),
  }));
  return (
    <SingleSelectSheet
      id={props.id}
      name={name}
      disabled={disabled}
      label={props["aria-label"]}
      options={options}
      value={String(value ?? own)}
      onChange={(next) => {
        setOwn(next);
        onChange?.({ target: { value: next, name } });
      }}
    />
  );
}
