"use client"

import { Select } from "@base-ui/react/select"
import { Check, ChevronDown } from "lucide-react"

import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

const options = [
  { value: "featured", label: "Featured" },
  { value: "newest", label: "Newest" },
  { value: "pay", label: "Highest Pay" },
] as const

export type Sort = (typeof options)[number]["value"]

export function SortSelect({
  value,
  onChange,
}: {
  value: Sort
  onChange: (value: Sort) => void
}) {
  return (
    <Select.Root
      items={options}
      value={value}
      onValueChange={(next) => {
        if (next) onChange(next)
      }}
      modal={false}
    >
      <Select.Trigger
        aria-label="Sort jobs"
        className={cn(
          buttonVariants({ variant: "outline" }),
          "h-10 w-38 justify-between rounded-md border-input bg-transparent px-4 font-normal hover:border-bronze hover:bg-transparent aria-expanded:bg-transparent"
        )}
      >
        <Select.Value />
        <Select.Icon>
          <ChevronDown aria-hidden strokeWidth={1.5} />
        </Select.Icon>
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner
          align="end"
          sideOffset={6}
          alignItemWithTrigger={false}
          className="z-40 outline-none"
        >
          <Select.Popup className="w-(--anchor-width) rounded-md border border-input bg-card py-1.5 text-sm text-card-foreground transition-opacity duration-150 outline-none data-ending-style:opacity-0 data-starting-style:opacity-0 motion-reduce:transition-none">
            <Select.List>
              {options.map((option) => (
                <Select.Item
                  key={option.value}
                  value={option.value}
                  className="flex h-10 cursor-default items-center justify-between px-4 outline-none select-none data-highlighted:bg-muted data-selected:text-bronze"
                >
                  <Select.ItemText>{option.label}</Select.ItemText>
                  <Select.ItemIndicator>
                    <Check aria-hidden strokeWidth={1.5} className="size-4" />
                  </Select.ItemIndicator>
                </Select.Item>
              ))}
            </Select.List>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  )
}
