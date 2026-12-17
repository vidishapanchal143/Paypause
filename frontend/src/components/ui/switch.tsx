import * as SwitchPrimitive from "@radix-ui/react-switch";

type SwitchProps = {
  checked: boolean;
  label: string;
  onCheckedChange: (checked: boolean) => void;
};

export function Switch({ checked, label, onCheckedChange }: SwitchProps) {
  return (
    <SwitchPrimitive.Root
      checked={checked}
      onCheckedChange={onCheckedChange}
      aria-label={label}
      className="theme-switch"
    >
      <SwitchPrimitive.Thumb className="theme-switch-thumb" />
    </SwitchPrimitive.Root>
  );
}
