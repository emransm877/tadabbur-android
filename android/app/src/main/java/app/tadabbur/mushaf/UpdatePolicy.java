package app.tadabbur.mushaf;

import java.net.URI;
import java.util.regex.Pattern;

/** Shared strict validation for public release metadata. No URL supplied by web code is trusted. */
final class UpdatePolicy {
    static final String REPO = "emransm877/tadabbur-android";
    static final String API = "https://api.github.com/repos/" + REPO + "/releases/latest";
    static final String FALLBACK = "https://raw.githubusercontent.com/" + REPO + "/main/www/data/latest-release.json";
    private static final Pattern VERSION = Pattern.compile("v?([0-9]{1,9})\\.([0-9]{1,9})\\.([0-9]{1,9})");
    static boolean validVersion(String version) { return version != null && VERSION.matcher(version).matches(); }
    static String plainVersion(String version) { return version != null && version.startsWith("v") ? version.substring(1) : version; }
    static boolean newer(String candidate, String installed) {
        if (!validVersion(candidate) || !validVersion(installed)) return false;
        String[] a = plainVersion(candidate).split("\\."), b = plainVersion(installed).split("\\.");
        for (int i = 0; i < 3; i++) { int compared = Long.compare(Long.parseLong(a[i]), Long.parseLong(b[i])); if (compared != 0) return compared > 0; }
        return false;
    }
    static boolean officialApk(String tag, String name, String link) {
        if (!validVersion(tag) || name == null || !name.matches("(?i)[a-z0-9][a-z0-9._-]*\\.apk") || link == null) return false;
        try {
            URI uri = new URI(link);
            return "https".equals(uri.getScheme()) && "github.com".equals(uri.getHost()) && uri.getPort() == -1 && uri.getUserInfo() == null
                && uri.getQuery() == null && uri.getFragment() == null && ("/" + REPO + "/releases/download/" + tag + "/" + name).equals(uri.getRawPath());
        } catch (Exception ignored) { return false; }
    }
}
