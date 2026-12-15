import React from "react";
import { Link } from "react-router-dom";
import { Logo } from "../../marketplace/System";
import {
  ShieldCheck,
  Building2,
  PhoneCall,
  Mail,
  SlidersHorizontal,
  Compass,
  FileText,
  BadgeCheck,
  CheckCircle2
} from "lucide-react";

export function MarketFooter() {
  return (
    <footer className="im-footer nl-dark pt-12 pb-8">
      <div className="container mx-auto px-4">
        {/* Top Trust Banner */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pb-10 border-b border-slate-800/80 mb-10">
          <div className="flex items-center gap-3.5 p-4 rounded-xl bg-slate-900/50 border border-slate-800/60">
            <div className="w-10 h-10 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
              <BadgeCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-semibold text-white">OEM Verified Equipment</div>
              <div className="text-xs text-slate-400">Direct from certified global manufacturers</div>
            </div>
          </div>

          <div className="flex items-center gap-3.5 p-4 rounded-xl bg-slate-900/50 border border-slate-800/60">
            <div className="w-10 h-10 rounded-lg bg-sky-500/10 border border-sky-500/20 text-sky-400 flex items-center justify-center shrink-0">
              <SlidersHorizontal className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-semibold text-white">SpecMatrix Telemetry</div>
              <div className="text-xs text-slate-400">Side-by-side engineering parameter audits</div>
            </div>
          </div>

          <div className="flex items-center gap-3.5 p-4 rounded-xl bg-slate-900/50 border border-slate-800/60">
            <div className="w-10 h-10 rounded-lg bg-north-orange-deep/10 border border-north-orange-deep/20 text-north-orange-deep flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-semibold text-white">Escrow & Quality Gate</div>
              <div className="text-xs text-slate-400">Funds released only after pre-shipment inspection</div>
            </div>
          </div>
        </div>

        {/* Multi-column Navigation */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-8 pb-10 border-b border-slate-800/80">
          {/* Brand Info */}
          <div className="lg:col-span-2">
            <Link to="/" className="flex items-center gap-2.5 mb-3 text-decoration-none">
              <Logo dark/>
            </Link>
            <p className="text-xs text-slate-400 leading-relaxed max-w-sm mb-4">
              India's premier high-precision industrial procurement gateway. Enabling enterprises, MSMEs, and EPC contractors to source verified heavy machinery, CNC systems, and factory tooling with transparent telemetry.
            </p>
            <div className="flex items-center gap-2 text-xs font-mono text-emerald-400">
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
              <span>Grid Status: Optimal · ISO 9001:2015 Tier-1</span>
            </div>
          </div>

          {/* Quick Categories */}
          <div>
            <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-3.5">Industrial Catalog</h4>
            <ul className="space-y-2 text-xs">
              <li>
                <Link to="/products" className="text-slate-400 hover:text-white transition-colors text-decoration-none">
                  All Machinery & Tools
                </Link>
              </li>
              <li>
                <Link to="/products?category=CNC%20Machining" className="text-slate-400 hover:text-white transition-colors text-decoration-none">
                  CNC Machining Centers
                </Link>
              </li>
              <li>
                <Link to="/products?category=Motors%20%26%20Drives" className="text-slate-400 hover:text-white transition-colors text-decoration-none">
                  Motors, Pumps & Drives
                </Link>
              </li>
              <li>
                <Link to="/products?category=Generators%20%26%20Power" className="text-slate-400 hover:text-white transition-colors text-decoration-none">
                  Heavy Power Systems
                </Link>
              </li>
              <li>
                <Link to="/price-finder" className="text-amber-400 hover:text-amber-300 font-medium transition-colors text-decoration-none flex items-center gap-1">
                  <span>Price Benchmarking</span>
                </Link>
              </li>
            </ul>
          </div>

          {/* Enterprise & Procurement */}
          <div>
            <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-3.5">Enterprise Portal</h4>
            <ul className="space-y-2 text-xs">
              <li>
                <Link to="/compare" className="text-slate-400 hover:text-white transition-colors text-decoration-none">
                  SpecMatrix Comparison
                </Link>
              </li>
              <li>
                <Link to="/register?role=vendor" className="text-slate-400 hover:text-white transition-colors text-decoration-none">
                  Register as Verified Vendor
                </Link>
              </li>
              <li>
                <Link to="/about" className="text-slate-400 hover:text-white transition-colors text-decoration-none">
                  About Our Platform
                </Link>
              </li>
              <li>
                <Link to="/contact" className="text-slate-400 hover:text-white transition-colors text-decoration-none">
                  Corporate Inquiries
                </Link>
              </li>
              <li>
                <Link to="/account" className="text-slate-400 hover:text-white transition-colors text-decoration-none">
                  Buyer Procurement Desk
                </Link>
              </li>
            </ul>
          </div>

          {/* Hotline & Contact */}
          <div>
            <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-3.5">Procurement Helpdesk</h4>
            <ul className="space-y-2.5 text-xs">
              <li className="flex items-center gap-2">
                <PhoneCall className="w-3.5 h-3.5 text-north-orange-deep" />
                <a href="tel:+917903553221" className="text-slate-300 hover:text-white transition-colors text-decoration-none">
                  +91 7903553221
                </a>
              </li>
              <li className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-sky-400" />
                <a href="mailto:support@industrymandi.com" className="text-slate-300 hover:text-white transition-colors text-decoration-none">
                  support@industrymandi.com
                </a>
              </li>
              <li className="pt-2 text-[11px] text-slate-500 leading-normal">
                Hours: Mon–Sat, 8:00 AM – 8:00 PM IST
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <div>
            © {new Date().getFullYear()} Industry Mandi Technologies Pvt. Ltd. All rights reserved.
          </div>
          <div className="flex items-center gap-4 text-xs">
            <span className="flex items-center gap-1 text-slate-400">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              Escrow Secured
            </span>
            <span className="text-slate-700">•</span>
            <span className="text-slate-400">ISO 9001:2015 Tier-1</span>
          </div>
        </div>
      </div>
    </footer>
  );
}

export default MarketFooter;
