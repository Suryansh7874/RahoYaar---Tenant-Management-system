
import { Link } from "react-router-dom";

const sections = [
  {
    title: "1. Introduction",
    content: (
      <p>
        RahoYaar is a tenant and accommodation management platform designed to
        facilitate communication, accommodation management, billing and
        administrative services for residents.
        This Privacy Policy explains how RahoYaar collects, uses, stores and
        protects personal information. By using RahoYaar, you acknowledge the
        practices described in this policy.
      </p>
    ),
  },
  {
    title: "2. Information We Collect",
    content: (
      <>
        <h3 className="font-semibold mt-4 mb-2">A. Personal Information</h3>
        <ul className="list-disc pl-6 space-y-1">
          <li>Full name</li>
          <li>Email address</li>
          <li>Phone number</li>
          <li>Residential and other contact details</li>
          <li>Parent or guardian contact information</li>
          <li>Profile photograph</li>
        </ul>

        <h3 className="font-semibold mt-4 mb-2">B. Identity Documents</h3>
        <p>
          Aadhaar information and uploaded Aadhaar documents, where required
          for accommodation verification.
        </p>

        <h3 className="font-semibold mt-4 mb-2">C. Financial Information</h3>
        <ul className="list-disc pl-6 space-y-1">
          <li>Monthly rent and electricity billing records</li>
          <li>Payment requests and payment status</li>
          <li>Transaction reference numbers (UTR), when voluntarily provided</li>
          <li>Outstanding balances and payment history</li>
        </ul>
        <p className="mt-2">
          RahoYaar does not require tenants to upload payment screenshots.
        </p>

        <h3 className="font-semibold mt-4 mb-2">D. Community Information</h3>
        <ul className="list-disc pl-6 space-y-1">
          <li>Suggestions submitted by tenants</li>
          <li>Maintenance requests</li>
          <li>Public notice acknowledgement records</li>
        </ul>

        <h3 className="font-semibold mt-4 mb-2">E. Authentication Information</h3>
        <ul className="list-disc pl-6 space-y-1">
          <li>Account credentials and authentication-related information</li>
          <li>
            Information obtained through Google Sign-In, if used, such as your
            verified email address and basic profile information.
          </li>
        </ul>
      </>
    ),
  },
  {
    title: "3. How We Use Your Information",
    content: (
      <>
        <p>Information collected through RahoYaar is used to:</p>
        <ul className="list-disc pl-6 space-y-1 mt-2">
          <li>Manage tenant accounts and accommodation records.</li>
          <li>Verify tenant identity where necessary.</li>
          <li>Maintain room occupancy information.</li>
          <li>Generate and manage monthly bills.</li>
          <li>Track rent and electricity payments.</li>
          <li>Communicate important announcements and reminders.</li>
          <li>Process suggestions and maintenance requests.</li>
          <li>Maintain administrative and financial records.</li>
          <li>Authenticate users and protect accounts.</li>
        </ul>
        <p className="mt-2">
          We do not use tenant information for unrelated advertising purposes.
        </p>
      </>
    ),
  },
  {
    title: "4. Storage and Security",
    content: (
      <>
        <p>RahoYaar uses third-party infrastructure providers:</p>
        <ul className="list-disc pl-6 space-y-2 mt-2">
          <li>
            <strong>Supabase Storage:</strong> For storing uploaded tenant
            documents.
          </li>
          <li>
            <strong>Neon PostgreSQL:</strong> For application records and
            database information.
          </li>
          <li>
            <strong>Render:</strong> For backend application hosting.
          </li>
          <li>
            <strong>Vercel:</strong> For frontend application hosting.
          </li>
        </ul>
        <p className="mt-3">
          Uploaded identity documents and profile photographs are stored in
          private storage. Access is restricted to authorized application
          workflows and administrators.
        </p>
        <p className="mt-2">
          We implement access controls and other reasonable security measures
          to protect personal information. However, no internet-based system
          can guarantee absolute security.
        </p>
      </>
    ),
  },
  {
    title: "5. Information Access and Sharing",
    content: (
      <p>
        Authorized RahoYaar administrators may access relevant tenant
        information for accommodation management, identity verification,
        billing and administrative purposes. Tenant information is not sold
        or rented to advertisers. Information may be processed by
        infrastructure providers as necessary to operate the platform, or
        disclosed where required by applicable law.
      </p>
    ),
  },
  {
    title: "6. Google Sign-In",
    content: (
      <>
        <p>
          RahoYaar may offer Google Sign-In as an alternative authentication
          method.
        </p>
        <ul className="list-disc pl-6 space-y-1 mt-2">
          <li>Google is used to verify your identity.</li>
          <li>
            RahoYaar receives information necessary to authenticate your
            account, such as your email address and basic profile information.
          </li>
          <li>
            Google Sign-In is intended for authentication of existing
            registered tenant accounts.
          </li>
          <li>
            Google authentication does not independently grant administrator
            privileges.
          </li>
        </ul>
        <p className="mt-2">
          RahoYaar does not use Google account information for advertising.
        </p>
      </>
    ),
  },
  {
    title: "7. Data Retention",
    content: (
      <p>
        Personal information is retained for as long as reasonably necessary
        for accommodation management, billing, recordkeeping, security and
        applicable legal obligations. Historical tenant, billing and payment
        records may be retained after a tenant moves out to preserve financial
        and administrative history. Identity documents and other personal
        information will be handled in accordance with applicable retention
        requirements and legitimate operational needs.
      </p>
    ),
  },
  {
    title: "8. Your Rights and Requests",
    content: (
      <>
        <p>Subject to applicable law, you may request:</p>
        <ul className="list-disc pl-6 space-y-1 mt-2">
          <li>Access to your personal information.</li>
          <li>Correction of inaccurate information.</li>
          <li>
            Deletion of personal information where legally and operationally
            permissible.
          </li>
          <li>Clarification regarding the use of your information.</li>
        </ul>
        <p className="mt-2">
          Certain financial, tenancy or administrative records may need to be
          retained where required by law or legitimate recordkeeping
          obligations.
        </p>
        <p className="mt-2">
          For privacy-related requests, contact the RahoYaar administration
          using the contact information provided on the website.
        </p>
      </>
    ),
  },
  {
    title: "9. Cookies and Authentication",
    content: (
      <p>
        RahoYaar may use browser storage, session mechanisms and related
        technologies to maintain authentication, remember application
        preferences and support essential platform functionality. These
        technologies are not intended for third-party advertising.
      </p>
    ),
  },
  {
    title: "10. Children's Privacy",
    content: (
      <p>
        RahoYaar is intended for individuals legally capable of entering into
        the relevant accommodation arrangement. The platform is not designed
        for independent use by children.
      </p>
    ),
  },
  {
    title: "11. Changes to This Policy",
    content: (
      <p>
        RahoYaar may update this Privacy Policy when its functionality, data
        practices or applicable legal requirements change. The latest version
        will be published on this page along with its effective date.
      </p>
    ),
  },
];

export function PrivacyPolicy() {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#081329] text-slate-800 dark:text-slate-200">
      <header className="bg-[#0B1739] text-white">
        <div className="max-w-5xl mx-auto px-5 py-8">
          <Link
            to="/"
            className="text-sm text-blue-200 hover:text-white transition"
          >
            ← Back to RahoYaar
          </Link>
          <h1 className="text-3xl sm:text-4xl font-bold mt-5">
            Privacy Policy
          </h1>
          <p className="text-blue-200 mt-2">RahoYaar</p>
          <p className="text-sm text-blue-100 mt-4">
            Effective Date: 1 January 2027
          </p>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-5 py-10">
        <div className="bg-white dark:bg-[#101f3d] border border-slate-200 dark:border-slate-700 rounded-2xl p-5 sm:p-9 shadow-sm">
          <p className="leading-7 mb-8">
            This Privacy Policy explains how RahoYaar collects, uses, stores
            and protects personal information when you use our platform.
          </p>

          <div className="space-y-8">
            {sections.map((section) => (
              <section
                key={section.title}
                className="border-b border-slate-200 dark:border-slate-700 pb-7 last:border-0"
              >
                <h2 className="text-lg sm:text-xl font-bold text-[#0B3B80] dark:text-blue-300 mb-3">
                  {section.title}
                </h2>
                <div className="text-sm sm:text-base leading-7 text-slate-600 dark:text-slate-300">
                  {section.content}
                </div>
              </section>
            ))}

            <section>
              <h2 className="text-lg sm:text-xl font-bold text-[#0B3B80] dark:text-blue-300 mb-3">
                12. Contact Information
              </h2>
              <p className="leading-7">
                For privacy-related questions, data access requests or
                concerns, contact:
              </p>
              <div className="mt-3 p-4 rounded-xl bg-slate-50 dark:bg-[#17294a]">
                <p className="font-semibold">RahoYaar Administration</p>
                <p className="mt-1">
                  Email:{" "}
                  <a
                    href="mailto:YOUR_OFFICIAL_EMAIL"
                    className="text-blue-600 dark:text-blue-400 hover:underline"
                  >
                    YOUR_OFFICIAL_EMAIL
                  </a>
                </p>
                <p>
                  Website:{" "}
                  <a
                    href="https://rahoyaar.vercel.app"
                    className="text-blue-600 dark:text-blue-400 hover:underline"
                  >
                    rahoyaar.vercel.app
                  </a>
                </p>
              </div>
            </section>
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400 mt-8 border-t border-slate-200 dark:border-slate-700 pt-5">
            This Privacy Policy describes the intended operation of RahoYaar.
            It should be reviewed and updated whenever the platform's data
            collection, storage or processing practices change.
          </p>
        </div>
      </main>

      <footer className="text-center text-sm text-slate-500 dark:text-slate-400 py-6">
        © {new Date().getFullYear()} RahoYaar. All rights reserved.
      </footer>
    </div>
  );
}

export default PrivacyPolicy;
