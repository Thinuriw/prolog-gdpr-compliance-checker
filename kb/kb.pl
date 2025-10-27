% kb/kb.pl
:- module(kb, [
    policy_name/1,
    basis/1,
    weight/2
]).

% Display name for UI / reports
policy_name('GDPR Compliance Policy v1 (EU 2016/679)').

% Lawful bases recognised (Art.6)
basis(consent).
basis(contract).
basis(legal_obligation).
basis(legitimate_interest).
basis(public_task).
basis(vital_interests).

% Rule weights: FAIL subtracts full weight, WARN subtracts half.
weight(gdpr_a6_basis, 14).
weight(gdpr_a9_sensitive, 12).
weight(gdpr_a35_dpia, 12).
weight(gdpr_a5e_retention, 10).
weight(gdpr_a32_encryption, 10).
weight(gdpr_a32_access, 10).
weight(gdpr_xfer_scc, 12).
weight(gdpr_a33_breach, 10).
weight(gdpr_a8_minors, 10).
weight(gdpr_a28_dpa, 10).
weight(gdpr_lia_needed, 6).
weight(gdpr_consent_mgmt, 6).

% Additional checks
weight(gdpr_a13_notice, 12).
weight(gdpr_a30_rops, 10).
weight(gdpr_a37_dpo, 12).
weight(gdpr_a12_rights, 8).
weight(gdpr_vendor_risk, 6).
