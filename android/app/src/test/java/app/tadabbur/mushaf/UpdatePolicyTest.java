package app.tadabbur.mushaf;

import org.junit.Test;
import static org.junit.Assert.*;

public class UpdatePolicyTest {
    @Test public void comparesNumericVersionsAndRejectsUnstableVersions() {
        assertTrue(UpdatePolicy.newer("v1.10.0", "1.9.9"));
        assertFalse(UpdatePolicy.newer("v1.1.0", "1.1.0"));
        assertFalse(UpdatePolicy.newer("v1.0.9", "1.1.0"));
        assertFalse(UpdatePolicy.newer("1.2.0-beta", "1.1.0"));
        assertFalse(UpdatePolicy.newer("9999999999999.0.0", "1.1.0"));
    }
    @Test public void acceptsOnlyExactOfficialReleaseAssetPaths() {
        String good = "https://github.com/emransm877/tadabbur-android/releases/download/v1.2.0/Tadabbur-1.2.0.apk";
        assertTrue(UpdatePolicy.officialApk("v1.2.0", "Tadabbur-1.2.0.apk", good));
        for (String bad : new String[] { good.replace("github.com", "github.com.evil.example"), good.replace("https:", "http:"), good.replace("v1.2.0/", "v9.0.0/"), good + "?redirect=x", good + "#fragment", good.replace("github.com", "user@github.com"), good.replace("github.com", "github.com:443"), good.replace("tadabbur-android/", "other/"), good.replace("Tadabbur-1.2.0.apk", "%54adabbur-1.2.0.apk") }) assertFalse(bad, UpdatePolicy.officialApk("v1.2.0", "Tadabbur-1.2.0.apk", bad));
    }
}
