use crate::error::{ForgeError, ForgeResult};
use bytes::Bytes;
use futures::StreamExt;
use reqwest::redirect::Policy;
use reqwest::Client;
use std::net::{IpAddr, Ipv4Addr, Ipv6Addr};
use std::time::Duration;
use tracing::debug;
use url::Url;

const MAX_REDIRECTS: usize = 5;

pub struct SsrfSafeDownloader {
    client: Client,
    max_size_bytes: usize,
    timeout: Duration,
}

impl SsrfSafeDownloader {
    pub fn new(max_size_bytes: usize, timeout_secs: u64) -> Self {
        let timeout = Duration::from_secs(timeout_secs);

        // Disable automatic redirects so `download()` resolves DNS and verifies
        // every redirect hop against SSRF rules before following it (AUD-004).
        let client = Client::builder()
            .timeout(timeout)
            .redirect(Policy::none())
            .build()
            .unwrap_or_default();

        Self {
            client,
            max_size_bytes,
            timeout,
        }
    }

    /// Resolve a redirect `Location` header relative to `current_url` and validate scheme/host rules.
    pub fn resolve_redirect_target(current_url: &Url, location: &str) -> ForgeResult<Url> {
        let next_url = current_url.join(location).map_err(|e| {
            ForgeError::SsrfViolation(format!("Invalid redirect target '{location}': {e}"))
        })?;
        Self::verify_url_target(&next_url)?;
        Ok(next_url)
    }

    /// Verifies scheme and IP targets against SSRF
    pub fn verify_url_target(url: &Url) -> ForgeResult<()> {
        let scheme = url.scheme().to_lowercase();
        if scheme != "http" && scheme != "https" {
            return Err(ForgeError::SsrfViolation(format!(
                "Invalid URL scheme '{scheme}': only http and https are permitted"
            )));
        }

        let host_str = url.host_str().ok_or_else(|| {
            ForgeError::SsrfViolation("URL must contain a valid hostname".to_string())
        })?;

        // If host is an IP literal, verify directly
        if let Ok(ip) = host_str.parse::<IpAddr>() {
            return Self::check_ip_security(ip);
        }

        // Check obvious blocked hostnames
        let lower_host = host_str.to_lowercase();
        if lower_host == "localhost"
            || lower_host.ends_with(".localhost")
            || lower_host.ends_with(".local")
            || lower_host.ends_with(".internal")
        {
            return Err(ForgeError::SsrfViolation(format!(
                "Forbidden internal hostname: {host_str}"
            )));
        }

        Ok(())
    }

    /// Check if IP address is private, loopback, link-local, multicast, or unspecified
    pub fn check_ip_security(ip: IpAddr) -> ForgeResult<()> {
        match ip {
            IpAddr::V4(ipv4) => {
                if ipv4.is_loopback() {
                    return Err(ForgeError::SsrfViolation(format!(
                        "Loopback IP blocked: {ipv4}"
                    )));
                }
                if ipv4.is_private() {
                    return Err(ForgeError::SsrfViolation(format!(
                        "Private IP blocked: {ipv4}"
                    )));
                }
                if ipv4.is_link_local() {
                    return Err(ForgeError::SsrfViolation(format!(
                        "Link-local IP blocked: {ipv4}"
                    )));
                }
                if ipv4.is_broadcast() {
                    return Err(ForgeError::SsrfViolation(format!(
                        "Broadcast IP blocked: {ipv4}"
                    )));
                }
                if ipv4.is_multicast() {
                    return Err(ForgeError::SsrfViolation(format!(
                        "Multicast IP blocked: {ipv4}"
                    )));
                }
                if ipv4.is_unspecified() {
                    return Err(ForgeError::SsrfViolation(format!(
                        "Unspecified IP blocked: {ipv4}"
                    )));
                }
                // Check Cloud Metadata IP (169.254.169.254)
                if ipv4 == Ipv4Addr::new(169, 254, 169, 254) {
                    return Err(ForgeError::SsrfViolation(
                        "Cloud instance metadata endpoint blocked".to_string(),
                    ));
                }
            }
            IpAddr::V6(ipv6) => {
                if ipv6.is_loopback() {
                    return Err(ForgeError::SsrfViolation(format!(
                        "Loopback IPv6 blocked: {ipv6}"
                    )));
                }
                if ipv6.is_multicast() {
                    return Err(ForgeError::SsrfViolation(format!(
                        "Multicast IPv6 blocked: {ipv6}"
                    )));
                }
                if ipv6.is_unspecified() {
                    return Err(ForgeError::SsrfViolation(format!(
                        "Unspecified IPv6 blocked: {ipv6}"
                    )));
                }
                // Check IPv4-mapped IPv6 addresses (e.g. ::ffff:127.0.0.1)
                if let Some(mapped_v4) = ipv6.to_ipv4_mapped() {
                    return Self::check_ip_security(IpAddr::V4(mapped_v4));
                }
                let octets = ipv6.octets();
                // Check IPv6 ULA (fc00::/7)
                if (octets[0] & 0xfe) == 0xfc {
                    return Err(ForgeError::SsrfViolation(format!(
                        "Unique local IPv6 blocked: {ipv6}"
                    )));
                }
                // Check IPv6 Link-Local (fe80::/10)
                if octets[0] == 0xfe && (octets[1] & 0xc0) == 0x80 {
                    return Err(ForgeError::SsrfViolation(format!(
                        "Link-local IPv6 blocked: {ipv6}"
                    )));
                }
            }
        }
        Ok(())
    }

    /// Asynchronously resolve DNS and verify all returned addresses
    pub async fn resolve_and_verify(&self, url: &Url) -> ForgeResult<()> {
        Self::verify_url_target(url)?;

        let host = url.host_str().unwrap();
        let port = url.port_or_known_default().unwrap_or(80);
        let host_with_port = format!("{host}:{port}");

        let addrs = tokio::net::lookup_host(host_with_port)
            .await
            .map_err(|e| ForgeError::Media(format!("DNS resolution failed for '{host}': {e}")))?;

        let mut checked_any = false;
        for socket_addr in addrs {
            checked_any = true;
            Self::check_ip_security(socket_addr.ip())?;
        }

        if !checked_any {
            return Err(ForgeError::Media(format!(
                "No DNS records found for host '{host}'"
            )));
        }

        Ok(())
    }

    /// Download media safely with streaming size cap and DNS-verified redirect hops
    pub async fn download(&self, raw_url: &str) -> ForgeResult<(Bytes, &'static str)> {
        let mut current_url = Url::parse(raw_url)
            .map_err(|e| ForgeError::Media(format!("Invalid image URL '{raw_url}': {e}")))?;

        let mut hops = 0usize;
        let response = loop {
            self.resolve_and_verify(&current_url).await?;

            let resp = self
                .client
                .get(current_url.clone())
                .send()
                .await
                .map_err(|e| {
                    ForgeError::Media(format!("HTTP request failed for '{raw_url}': {e}"))
                })?;

            if resp.status().is_redirection() {
                if hops >= MAX_REDIRECTS {
                    return Err(ForgeError::SsrfViolation(format!(
                        "Too many redirects (>{MAX_REDIRECTS}) while fetching '{raw_url}'"
                    )));
                }
                let location = resp
                    .headers()
                    .get(reqwest::header::LOCATION)
                    .and_then(|v| v.to_str().ok())
                    .ok_or_else(|| {
                        ForgeError::Media(format!(
                            "Redirect response for '{current_url}' missing valid Location header"
                        ))
                    })?;
                current_url = Self::resolve_redirect_target(&current_url, location)?;
                hops += 1;
                continue;
            }

            break resp;
        };

        let status = response.status();
        if !status.is_success() {
            return Err(ForgeError::Media(format!(
                "HTTP request for '{raw_url}' returned status {status}"
            )));
        }

        if let Some(content_length) = response.content_length() {
            if content_length as usize > self.max_size_bytes {
                return Err(ForgeError::Media(format!(
                    "Image at '{raw_url}' exceeds maximum size limit ({} > {} bytes)",
                    content_length, self.max_size_bytes
                )));
            }
        }

        let mut stream = response.bytes_stream();
        let mut buffer = Vec::new();

        while let Some(chunk_result) = stream.next().await {
            let chunk = chunk_result.map_err(|e| {
                ForgeError::Media(format!("Error reading body chunk from '{raw_url}': {e}"))
            })?;

            if buffer.len() + chunk.len() > self.max_size_bytes {
                return Err(ForgeError::Media(format!(
                    "Image at '{raw_url}' exceeded maximum size limit of {} bytes while downloading",
                    self.max_size_bytes
                )));
            }
            buffer.extend_from_slice(&chunk);
        }

        let bytes = Bytes::from(buffer);
        let ext = Self::detect_image_extension(&bytes).ok_or_else(|| {
            ForgeError::Media(format!(
                "Downloaded content from '{raw_url}' is not a supported image format (JPEG, PNG, WebP, AVIF, GIF)"
            ))
        })?;

        debug!(url = %raw_url, size = bytes.len(), extension = %ext, "Successfully downloaded image");
        Ok((bytes, ext))
    }

    /// Detect image format by examining magic bytes
    pub fn detect_image_extension(data: &[u8]) -> Option<&'static str> {
        if data.len() < 12 {
            return None;
        }

        // JPEG: FF D8 FF
        if data.starts_with(&[0xFF, 0xD8, 0xFF]) {
            return Some("jpg");
        }

        // PNG: 89 50 4E 47 0D 0A 1A 0A
        if data.starts_with(&[0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]) {
            return Some("png");
        }

        // GIF: GIF87a or GIF89a
        if data.starts_with(b"GIF87a") || data.starts_with(b"GIF89a") {
            return Some("gif");
        }

        // WebP: RIFF....WEBP
        if data.starts_with(b"RIFF") && &data[8..12] == b"WEBP" {
            return Some("webp");
        }

        // AVIF: check ftyp box (offset 4 is 'ftyp', offset 8 contains 'avif' or 'avis')
        if &data[4..8] == b"ftyp" && (&data[8..12] == b"avif" || &data[8..12] == b"avis") {
            return Some("avif");
        }

        None
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_detect_image_extension() {
        assert_eq!(
            SsrfSafeDownloader::detect_image_extension(&[
                0xFF, 0xD8, 0xFF, 0xE0, 0, 0, 0, 0, 0, 0, 0, 0
            ]),
            Some("jpg")
        );
        assert_eq!(
            SsrfSafeDownloader::detect_image_extension(&[
                0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0, 0, 0, 0
            ]),
            Some("png")
        );
        assert_eq!(
            SsrfSafeDownloader::detect_image_extension(b"GIF89a......"),
            Some("gif")
        );
        assert_eq!(
            SsrfSafeDownloader::detect_image_extension(b"RIFF....WEBP"),
            Some("webp")
        );
        assert_eq!(
            SsrfSafeDownloader::detect_image_extension(b"invalid data"),
            None
        );
    }

    #[test]
    fn test_ssrf_ip_security_blocking() {
        // Loopback
        assert!(SsrfSafeDownloader::check_ip_security("127.0.0.1".parse().unwrap()).is_err());
        assert!(SsrfSafeDownloader::check_ip_security("::1".parse().unwrap()).is_err());

        // Private IPv4 (RFC 1918)
        assert!(SsrfSafeDownloader::check_ip_security("10.0.0.1".parse().unwrap()).is_err());
        assert!(SsrfSafeDownloader::check_ip_security("172.16.0.1".parse().unwrap()).is_err());
        assert!(SsrfSafeDownloader::check_ip_security("192.168.1.1".parse().unwrap()).is_err());

        // Cloud Metadata IP
        assert!(SsrfSafeDownloader::check_ip_security("169.254.169.254".parse().unwrap()).is_err());

        // Link-local
        assert!(SsrfSafeDownloader::check_ip_security("169.254.1.1".parse().unwrap()).is_err());

        // Public IPs should pass
        assert!(SsrfSafeDownloader::check_ip_security("8.8.8.8".parse().unwrap()).is_ok());
        assert!(SsrfSafeDownloader::check_ip_security("1.1.1.1".parse().unwrap()).is_ok());
    }

    #[test]
    fn test_ssrf_url_verification() {
        let good_url = Url::parse("https://images.unsplash.com/photo-1234").unwrap();
        assert!(SsrfSafeDownloader::verify_url_target(&good_url).is_ok());

        let file_scheme = Url::parse("file:///etc/passwd").unwrap();
        assert!(SsrfSafeDownloader::verify_url_target(&file_scheme).is_err());

        let localhost_url = Url::parse("http://localhost:8000/image.jpg").unwrap();
        assert!(SsrfSafeDownloader::verify_url_target(&localhost_url).is_err());

        let internal_url = Url::parse("http://app.internal/image.jpg").unwrap();
        assert!(SsrfSafeDownloader::verify_url_target(&internal_url).is_err());
    }

    #[test]
    fn test_ssrf_ipv6_and_special_ranges_blocked() {
        assert!(
            SsrfSafeDownloader::check_ip_security("::ffff:127.0.0.1".parse().unwrap()).is_err()
        );
        assert!(SsrfSafeDownloader::check_ip_security("fc00::1".parse().unwrap()).is_err());
        assert!(SsrfSafeDownloader::check_ip_security("fe80::1".parse().unwrap()).is_err());
        assert!(SsrfSafeDownloader::check_ip_security("255.255.255.255".parse().unwrap()).is_err());
        assert!(SsrfSafeDownloader::check_ip_security("224.0.0.1".parse().unwrap()).is_err());
        assert!(SsrfSafeDownloader::check_ip_security("0.0.0.0".parse().unwrap()).is_err());
    }

    #[test]
    fn test_ssrf_redirect_target_validation() {
        let base = Url::parse("https://cdn.example.com/assets/pic.jpg").unwrap();

        let rel = SsrfSafeDownloader::resolve_redirect_target(&base, "/v2/pic.webp").unwrap();
        assert_eq!(rel.as_str(), "https://cdn.example.com/v2/pic.webp");

        assert!(SsrfSafeDownloader::resolve_redirect_target(
            &base,
            "http://169.254.169.254/latest/"
        )
        .is_err());
        assert!(
            SsrfSafeDownloader::resolve_redirect_target(&base, "http://127.0.0.1:8000/secret")
                .is_err()
        );
        assert!(SsrfSafeDownloader::resolve_redirect_target(&base, "file:///etc/passwd").is_err());
    }

    #[test]
    fn test_detect_avif_and_short_buffers() {
        let mut avif = [0u8; 16];
        avif[4..8].copy_from_slice(b"ftyp");
        avif[8..12].copy_from_slice(b"avif");
        assert_eq!(
            SsrfSafeDownloader::detect_image_extension(&avif),
            Some("avif")
        );
        assert_eq!(
            SsrfSafeDownloader::detect_image_extension(&[0xFF, 0xD8]),
            None
        );
    }

    #[tokio::test]
    async fn test_download_rejects_loopback_target_via_dns_resolution() {
        let downloader = SsrfSafeDownloader::new(1024 * 1024, 5);
        let err = downloader
            .download("http://localhost:8000/pic.png")
            .await
            .unwrap_err();
        assert!(matches!(err, ForgeError::SsrfViolation(_)));
    }
}
