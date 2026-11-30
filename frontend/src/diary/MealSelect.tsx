import { Field, FieldLabel } from '@/components/ui/field'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { suggestMeals } from './meals.ts'

type Props = {
  id: string
  value: string
  mealNames: string[]
  onChange: (mealName: string) => void
}

export function MealSelect({ id, value, mealNames, onChange }: Props) {
  return (
    <Field>
      <FieldLabel htmlFor={id}>Refeição</FieldLabel>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger id={id} className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {suggestMeals([...mealNames, value]).map((name) => (
            <SelectItem key={name} value={name}>
              {name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  )
}
