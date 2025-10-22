import { FormControlBase } from '../form-control-base';
import { booleanAttribute, Component, forwardRef, Input, OnChanges } from '@angular/core';
import { NG_VALIDATORS, NG_VALUE_ACCESSOR, ValidationErrors, Validator } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';

export interface FormSelectOption {
  value: string | number | null;
  label: string;
}

type SelectValue = FormSelectOption['value'] | FormSelectOption['value'][];

@Component({
  selector: 'app-form-select',
  imports: [MatFormFieldModule, MatSelectModule],
  templateUrl: './form-select.component.html',
  styleUrl: './form-select.component.scss',
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => FormSelectComponent),
      multi: true,
    },
    {
      provide: NG_VALIDATORS,
      useExisting: forwardRef(() => FormSelectComponent),
      multi: true,
    },
  ],
})
export class FormSelectComponent
  extends FormControlBase<SelectValue>
  implements Validator, OnChanges
{
  @Input() placeholder = 'Wybierz';
  @Input() emptyValue: string | number | null = '';
  @Input() options: FormSelectOption[] = [];
  @Input({ transform: booleanAttribute }) multiple = false;
  @Input({ transform: booleanAttribute }) required = false;

  value: SelectValue = '';

  writeValue(value: SelectValue): void {
    this.value = value ?? (this.multiple ? [] : this.emptyValue);
  }

  changeValue(value: SelectValue): void {
    this.updateValue(value);
  }

  private onValidatorChange: () => void = () => undefined;

  registerOnValidatorChange(fn: () => void): void {
    this.onValidatorChange = fn;
  }

  ngOnChanges(): void {
    this.onValidatorChange();
  }

  validate(): ValidationErrors | null {
    if (this.disabled || !this.required) return null;
    if (Array.isArray(this.value)) return this.value.length ? null : { required: true };
    return this.value === null || this.value === '' ? { required: true } : null;
  }
}
