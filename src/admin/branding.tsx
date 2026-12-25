import Image from "next/image";
import { Link } from "@payloadcms/ui";
import type { ServerProps } from "payload";
import { brand, site } from "@/content/site";

/** Full logo on the sign-in screens. The theme decides which lettering shows. */
export function AdminLogo() {
  return (
    <span className="escdu-logo">
      <Image src={brand.logo.src} alt={brand.logo.alt} width={280} height={66} loading="eager" className="escdu-logo__on-light" />
      <Image src={brand.logoLight.src} alt={brand.logoLight.alt} width={280} height={66} loading="eager" className="escdu-logo__on-dark" />
    </span>
  );
}

/** Small mark at the start of the breadcrumbs. */
export function AdminIcon() {
  return <Image src={brand.mark.src} alt="Dashboard" width={16} height={18} className="escdu-icon" />;
}

export function LoginIntro() {
  return (
    <div className="escdu-login-intro">
      <h1>Website administration</h1>
      <p>Sign in to manage the {site.name} website.</p>
    </div>
  );
}

export function NavBrand({ payload }: ServerProps) {
  return (
    <Link href={payload.config.routes.admin} className="escdu-nav-brand" prefetch={false}>
      <Image src={brand.logo.src} alt={`${brand.logo.alt}: dashboard`} width={156} height={37} loading="eager" className="escdu-logo__on-light" />
      <Image src={brand.logoLight.src} alt={`${brand.logoLight.alt}: dashboard`} width={156} height={37} loading="eager" className="escdu-logo__on-dark" />
    </Link>
  );
}

export function NavWebsiteLink() {
  return (
    <a href="/" target="_blank" rel="noopener" className="escdu-nav-website">
      View website
      <span aria-hidden="true">↗</span>
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}
