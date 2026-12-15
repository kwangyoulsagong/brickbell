'use client';

import { Button } from 'design-system';
import { useEffect, useId, useRef, useState, type FormEvent } from 'react';

interface NameDialogProps {
  title: string;
  name: string;
  limit: number;
  onSave: (name: string) => void;
  onClose: () => void;
}

/** 이름 하나를 바꾸는 작은 창. 비우면 바꾸지 않는다 */
export function NameDialog({ title, name, limit, onSave, onClose }: NameDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [value, setValue] = useState(name);
  const inputId = useId();

  useEffect(() => {
    dialogRef.current?.showModal();
  }, []);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = value.trim();
    if (trimmed && trimmed !== name) onSave(trimmed.slice(0, limit));
    dialogRef.current?.close();
  };

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      aria-labelledby={`${inputId}-title`}
      className="bg-surface-raised text-primary m-auto w-[min(360px,calc(100vw-32px))] rounded-xl p-5 backdrop:bg-black/40"
    >
      <form onSubmit={handleSubmit}>
        <h2 id={`${inputId}-title`} className="text-20 font-extrabold">
          {title}
        </h2>
        <label htmlFor={inputId} className="sr-only">
          이름
        </label>
        <input
          id={inputId}
          value={value}
          maxLength={limit}
          onChange={(event) => setValue(event.target.value)}
          className="bg-default border-default text-16 outline-focus mt-4 h-11 w-full rounded-md border px-3 focus-visible:outline-3 focus-visible:outline-offset-2"
        />
        <p className="text-13 text-secondary mt-1 text-right">
          <span className="font-number">
            {value.length} / {limit}
          </span>
        </p>
        <div className="mt-4 flex gap-2">
          <Button type="button" variant="secondary" className="flex-1" onClick={() => dialogRef.current?.close()}>
            그만두기
          </Button>
          <Button type="submit" className="flex-1">
            바꾸기
          </Button>
        </div>
      </form>
    </dialog>
  );
}
