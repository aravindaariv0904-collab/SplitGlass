# Troubleshooting Guide

Common issues and resolutions for SplitGlass.

---

## 1. Authentication Problems

### Issue: Login fails with network error
- **Symptom**: Logging in displays a connection error popup.
- **Cause**: Supabase server configuration is invalid or firewall issues block connections.
- **Resolution**:
  1. Confirm your `.env` contains valid credentials.
  2. The application will operate fine in Demo Mode if keys are removed entirely, allowing you to test client components.

---

## 2. Receipt Upload Failures

### Issue: Receipts fail to upload to database
- **Symptom**: Uploading receipts returns "bucket not found" or permission warnings.
- **Cause**: The Supabase Storage Bucket `receipts` was not created or does not have public read/write permission.
- **Resolution**:
  - Open the Supabase dashboard, create a storage bucket named `receipts`, and set its policy permissions to public access.
