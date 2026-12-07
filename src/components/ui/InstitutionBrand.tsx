import Image from "next/image";
import clsx from "clsx";
import type { Institution } from "@/lib/institution";

export function InstitutionMark({ institution, className }: { institution: Institution; className?: string }) {
  return <Image src={institution.mark} alt={`${institution.shortName} logo`} width={244} height={256} className={clsx("h-8 w-auto", className)} priority />;
}

export function InstitutionSeal({ institution, onDark = false, className }: { institution: Institution; onDark?: boolean; className?: string }) {
  return <Image src={onDark ? institution.sealOnDark : institution.seal} alt={`${institution.name} logo`} width={638} height={640} className={clsx("h-auto", className)} priority />;
}

export function InstitutionLockup({ institution, className }: { institution: Institution; className?: string }) {
  return (
    <span className={clsx("inline-flex items-center gap-2.5", className)}>
      <span className="h-7 w-px bg-slate-200" aria-hidden />
      <InstitutionMark institution={institution} className="h-7 sm:h-8" />
      <span className="hidden leading-tight xl:block">
        <span className="block text-[13px] font-semibold text-slate-800">{institution.shortName}</span>
        <span className="block text-[10px] text-slate-500">{institution.city}</span>
      </span>
    </span>
  );
}
