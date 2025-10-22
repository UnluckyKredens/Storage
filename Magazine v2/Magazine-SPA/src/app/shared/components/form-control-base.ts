import { booleanAttribute, Directive, Input } from '@angular/core';
import { ControlValueAccessor } from '@angular/forms';

@Directive()
export abstract class FormControlBase<T> implements ControlValueAccessor {
  @Input() label = '';
  @Input({ transform: booleanAttribute }) disabled = false;

  abstract value: T;
  abstract writeValue(value: T | null): void;

  private onChange: (value: T) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  registerOnChange(fn: (value: T) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(disabled: boolean): void {
    this.disabled = disabled;
  }

  protected updateValue(value: T): void {
    this.value = value;
    this.onChange(value);
  }

  touch(): void {
    this.onTouched();
  }
}
