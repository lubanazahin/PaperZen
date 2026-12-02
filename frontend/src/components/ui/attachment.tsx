import * as React from "react";
import {
  DownloadIcon,
  FileTextIcon,
  Trash2Icon,
  type LucideIcon,
} from "lucide-react";

import { cn } from "@/lib/utils";

const FileIcon = FileTextIcon;
const DownloadActionIcon = DownloadIcon;
const RemoveActionIcon = Trash2Icon;

export type AttachmentProps = React.ComponentProps<"div">;

export function Attachment({ className, ...props }: AttachmentProps) {
  return (
    <div
      data-slot="attachment"
      className={cn(
        "flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm",
        className,
      )}
      {...props}
    />
  );
}

export type AttachmentMediaProps = React.ComponentProps<"div"> & {
  icon?: LucideIcon;
};

export function AttachmentMedia({
  className,
  icon: Icon = FileIcon,
  children,
  ...props
}: AttachmentMediaProps) {
  return (
    <div
      data-slot="attachment-media"
      className={cn(
        "flex size-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600",
        className,
      )}
      {...props}
    >
      {children ?? <Icon className="size-5" aria-hidden="true" />}
    </div>
  );
}

export type AttachmentContentProps = React.ComponentProps<"div">;

export function AttachmentContent({ className, ...props }: AttachmentContentProps) {
  return (
    <div
      data-slot="attachment-content"
      className={cn("min-w-0 flex-1", className)}
      {...props}
    />
  );
}

export type AttachmentTitleProps = React.ComponentProps<"p">;

export function AttachmentTitle({ className, ...props }: AttachmentTitleProps) {
  return (
    <p
      data-slot="attachment-title"
      className={cn("truncate text-sm font-semibold text-slate-900", className)}
      {...props}
    />
  );
}

export type AttachmentDescriptionProps = React.ComponentProps<"div">;

export function AttachmentDescription({
  className,
  ...props
}: AttachmentDescriptionProps) {
  return (
    <div
      data-slot="attachment-description"
      className={cn(
        "mt-1 flex items-center gap-1.5 text-xs text-slate-500",
        className,
      )}
      {...props}
    />
  );
}

export type AttachmentActionsProps = React.ComponentProps<"div">;

export function AttachmentActions({
  className,
  ...props
}: AttachmentActionsProps) {
  return (
    <div
      data-slot="attachment-actions"
      className={cn("flex shrink-0 items-center gap-1", className)}
      {...props}
    />
  );
}

export type AttachmentActionProps = React.ComponentProps<"button"> & {
  variant?: "default" | "danger";
};

export function AttachmentAction({
  className,
  variant = "default",
  type = "button",
  ...props
}: AttachmentActionProps) {
  return (
    <button
      data-slot="attachment-action"
      type={type}
      className={cn(
        "inline-flex size-8 items-center justify-center rounded-full text-slate-500 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50",
        variant === "danger"
          ? "hover:bg-red-50 hover:text-red-600"
          : "hover:bg-slate-100 hover:text-slate-900",
        className,
      )}
      {...props}
    />
  );
}

export function AttachmentDownloadAction({
  onClick,
  label = "Download attachment",
  ...props
}: Omit<AttachmentActionProps, "children"> & { label?: string }) {
  return (
    <AttachmentAction aria-label={label} onClick={onClick} {...props}>
      <DownloadActionIcon className="size-4" aria-hidden="true" />
    </AttachmentAction>
  );
}

export function AttachmentRemoveAction({
  onClick,
  label = "Remove attachment",
  ...props
}: Omit<AttachmentActionProps, "children"> & { label?: string }) {
  return (
    <AttachmentAction
      aria-label={label}
      variant="danger"
      onClick={onClick}
      {...props}
    >
      <RemoveActionIcon className="size-4" aria-hidden="true" />
    </AttachmentAction>
  );
}
