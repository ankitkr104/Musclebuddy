import Link from "next/link";
import { Camera, Clock, Mail, MapPin, MessageCircle } from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { BUSINESS_CONFIG } from "@/config/businessConfig";

export function Footer() {
  const currentYear = 2026;

  return (
    <footer className="mt-auto bg-mb-forest text-mb-white border-t border-mb-green">
      <div className="mb-container pt-12 pb-24 md:pb-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
        {/* Brand & Official Slogan */}
        <div>
          <BrandLogo variant="light" size="md" href="/" showTagline />
          <p className="mt-3 text-xs font-heading font-bold tracking-wider text-mb-leaf uppercase">
            {BUSINESS_CONFIG.slogan}
          </p>
          <p className="mt-3 text-sm text-mb-cream/80 max-w-xs leading-relaxed">
            {BUSINESS_CONFIG.officialDescription}
          </p>
          <p className="mt-3 flex items-start gap-2 text-xs text-mb-cream/75">
            <MapPin className="h-3.5 w-3.5 text-mb-leaf shrink-0 mt-0.5" />
            <span>{BUSINESS_CONFIG.address}</span>
          </p>
          <p className="mt-1.5 flex items-center gap-2 text-xs text-mb-cream/75">
            <Clock className="h-3.5 w-3.5 text-mb-leaf shrink-0" />
            <span>{BUSINESS_CONFIG.hours}</span>
          </p>
        </div>

        {/* Explore */}
        <div className="space-y-3">
          <h3 className="font-heading text-sm font-semibold uppercase tracking-wider text-mb-leaf">
            Explore
          </h3>
          <ul className="space-y-2 text-sm text-mb-cream/85">
            <li>
              <Link href="/#home" className="hover:text-mb-leaf transition-colors">
                Home
              </Link>
            </li>
            <li>
              <Link href="/#menu" className="hover:text-mb-leaf transition-colors">
                Menu
              </Link>
            </li>
            <li>
              <Link href="/about" className="hover:text-mb-leaf transition-colors">
                About Us
              </Link>
            </li>
            <li>
              <Link href="/contact" className="hover:text-mb-leaf transition-colors">
                Contact Us
              </Link>
            </li>
          </ul>
        </div>

        {/* Customer Information */}
        <div className="space-y-3">
          <h3 className="font-heading text-sm font-semibold uppercase tracking-wider text-mb-leaf">
            Customer Information
          </h3>
          <ul className="space-y-2 text-sm text-mb-cream/85">
            <li>
              <Link
                href="/privacy-policy"
                className="hover:text-mb-leaf transition-colors"
              >
                Privacy Policy
              </Link>
            </li>
            <li>
              <Link
                href="/terms-and-conditions"
                className="hover:text-mb-leaf transition-colors"
              >
                Terms &amp; Conditions
              </Link>
            </li>
            <li>
              <Link
                href="/refund-policy"
                className="hover:text-mb-leaf transition-colors"
              >
                Refund &amp; Cancellation Policy
              </Link>
            </li>
          </ul>
        </div>

        {/* Connect With Us */}
        <div className="space-y-3">
          <h3 className="font-heading text-sm font-semibold uppercase tracking-wider text-mb-leaf">
            Connect With Us
          </h3>
          <div className="flex flex-col gap-2.5 text-sm text-mb-cream/85">
            <a
              href={BUSINESS_CONFIG.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 hover:text-mb-leaf transition-colors"
            >
              <MessageCircle className="h-4 w-4 text-mb-leaf shrink-0" />
              <span>WhatsApp ({BUSINESS_CONFIG.whatsappDisplay})</span>
            </a>
            <a
              href={`mailto:${BUSINESS_CONFIG.contactEmail}`}
              className="inline-flex items-center gap-2 hover:text-mb-leaf transition-colors break-all"
            >
              <Mail className="h-4 w-4 text-mb-leaf shrink-0" />
              <span>Email ({BUSINESS_CONFIG.contactEmail})</span>
            </a>
            <a
              href={BUSINESS_CONFIG.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 hover:text-mb-leaf transition-colors"
            >
              <Camera className="h-4 w-4 text-mb-leaf shrink-0" />
              <span>Instagram ({BUSINESS_CONFIG.instagramHandle})</span>
            </a>
          </div>
          <p className="text-xs text-mb-cream/65 pt-3">
            © {currentYear} {BUSINESS_CONFIG.brandName}. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
