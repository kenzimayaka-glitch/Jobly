import com.android.apksig.ApkSigner;
import com.android.apksig.ApkVerifier;
import java.io.Console;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.LinkOption;
import java.nio.file.Path;
import java.security.Key;
import java.security.KeyStore;
import java.security.MessageDigest;
import java.security.PrivateKey;
import java.security.UnrecoverableKeyException;
import java.security.cert.X509Certificate;
import java.util.Arrays;
import java.util.HexFormat;
import java.util.List;

/** Offline signer for one verified Jobly release. No password arguments, files or environment variables. */
public final class JoblySign {
    private static final String APK_SHA256 = "__CANDIDATE_DIGEST__";
    private static final String CERT_SHA256 = "0314e54e8688ea8739bad754ab26b9b10524177c623e166b57cedc1b27d19c9a";
    private static final String ALIAS = "jobly-release";
    private static final String RESULT = "Jobly-0.1.4-5-signe.apk";
    private static final HexFormat HEX = HexFormat.of();

    private static byte[] digest(Path file) throws Exception {
        MessageDigest hash = MessageDigest.getInstance("SHA-256");
        try (InputStream stream = Files.newInputStream(file)) {
            byte[] buffer = new byte[65536];
            for (int n; (n = stream.read(buffer)) != -1; ) hash.update(buffer, 0, n);
        }
        return hash.digest();
    }

    private static boolean expected(X509Certificate certificate) throws Exception {
        if (certificate == null) return false;
        byte[] actual = MessageDigest.getInstance("SHA-256").digest(certificate.getEncoded());
        return MessageDigest.isEqual(HEX.parseHex(CERT_SHA256), actual);
    }

    private static Path localStore(Console terminal) {
        String base = System.getenv("LOCALAPPDATA");
        if (base != null && !base.isBlank()) {
            Path file = Path.of(base, "NAXA", "Signatures", "Jobly", "JOBLY-RELEASE.jks");
            if (file.isAbsolute() && Files.isRegularFile(file, LinkOption.NOFOLLOW_LINKS)) return file;
        }
        var roots = new java.util.LinkedHashSet<Path>();
        if (base != null && !base.isBlank()) roots.add(Path.of(base, "NAXA", "Signatures"));
        for (String sub : List.of("Documents", "Desktop", "Downloads", "NAXA", "AndroidStudioProjects")) {
            roots.add(Path.of(System.getProperty("user.home"), sub));
        }
        var copies = new java.util.LinkedHashSet<Path>();
        for (Path root : roots) {
            if (!root.isAbsolute() || root.toString().startsWith("\\\\") ||
                    !Files.isDirectory(root, LinkOption.NOFOLLOW_LINKS) || copies.size() >= 25) continue;
            try (var paths = Files.find(root, 4, (path, attributes) -> {
                    String name = path.getFileName().toString().toLowerCase(java.util.Locale.ROOT);
                    return attributes.isRegularFile() && name.contains("jobly") &&
                            (name.endsWith(".jks") || name.endsWith(".keystore") ||
                             name.endsWith(".p12") || name.endsWith(".pfx"));
                })) {
                paths.limit(25 - copies.size()).forEach(copies::add);
            } catch (java.io.IOException | java.io.UncheckedIOException | SecurityException ignored) {
                // A protected folder must not prevent manual path entry.
            }
        }
        int index = 0;
        for (Path copy : copies) terminal.printf("%d) %s%n", ++index, copy);
        String entry = terminal.readLine(copies.isEmpty()
                ? "Chemin local complet du magasin Jobly (sans mot de passe) : "
                : "Numero de la copie Jobly ou chemin local complet : ");
        if (entry != null && entry.strip().matches("[0-9]{1,2}")) {
            int choice = Integer.parseInt(entry.strip());
            if (choice <= 0 || choice > copies.size()) return null;
            Path file = List.copyOf(copies).get(choice - 1);
            return Files.isRegularFile(file, LinkOption.NOFOLLOW_LINKS) ? file : null;
        }
        if (entry == null || entry.isBlank()) return null;
        entry = entry.strip();
        if (entry.length() > 1 && entry.startsWith("\"") && entry.endsWith("\"")) {
            entry = entry.substring(1, entry.length() - 1);
        }
        if (entry.startsWith("\\\\") || entry.startsWith("//")) return null;
        Path file = Path.of(entry);
        return file.isAbsolute() && Files.isRegularFile(file, LinkOption.NOFOLLOW_LINKS) ? file : null;
    }

    private static int stop(String reason) {
        System.err.println(reason);
        return 1;
    }

    private static int run() throws Exception {
        Path dir = Path.of(JoblySign.class.getProtectionDomain().getCodeSource().getLocation().toURI());
        Path apk = dir.resolve("Jobly-unsigned.apk");
        Path output = dir.resolve(RESULT);
        if (!APK_SHA256.matches("[a-fA-F0-9]{64}")) return stop("Empreinte de la version absente ou invalide.");
        if (!Files.isRegularFile(apk, LinkOption.NOFOLLOW_LINKS)) return stop("Jobly-unsigned.apk introuvable.");
        if (!Files.notExists(output, LinkOption.NOFOLLOW_LINKS)) return stop("Fichier de sortie existant ou inaccessible. Aucun remplacement.");
        Path temporary = Files.createTempDirectory(dir, ".jobly-sign-");
        Path source = temporary.resolve("source.apk");
        Path signed = temporary.resolve("signed.apk");
        try {
            Files.copy(apk, source);
            byte[] pinned = HEX.parseHex(APK_SHA256);
            if (!MessageDigest.isEqual(pinned, digest(source))) return stop("APK refuse. Empreinte de la version incorrecte.");
            Console terminal = System.console();
            if (terminal == null) return stop("Utilisez un terminal interactif. Aucun mot de passe ne peut etre redirige.");
            Path store = localStore(terminal);
            if (store == null) return stop("Magasin Jobly indisponible.");
            X509Certificate certificate;
            Key key;
            char[] storePassword = terminal.readPassword("Mot de passe du magasin Jobly : ");
            if (storePassword == null || storePassword.length == 0) return stop("Operation annulee.");
            try {
                KeyStore keys = KeyStore.getInstance(store.toFile(), storePassword);
                if (!keys.isKeyEntry(ALIAS) || !(keys.getCertificate(ALIAS) instanceof X509Certificate verified)
                        || !expected(verified)) {
                    return stop("Alias ou certificat officiel Jobly incorrect. Signature refusee.");
                }
                certificate = verified;
                certificate.checkValidity();
                try {
                    key = keys.getKey(ALIAS, storePassword);
                } catch (UnrecoverableKeyException separatePassword) {
                    char[] keyPassword = terminal.readPassword("Mot de passe distinct de la cle Jobly : ");
                    if (keyPassword == null || keyPassword.length == 0) return stop("Operation annulee.");
                    try {
                        key = keys.getKey(ALIAS, keyPassword);
                    } finally {
                        Arrays.fill(keyPassword, '\0');
                    }
                }
            } finally {
                Arrays.fill(storePassword, '\0');
            }
            if (!(key instanceof PrivateKey privateKey)) return stop("Cle privee indisponible.");
            if (!MessageDigest.isEqual(pinned, digest(source))) return stop("Le candidat a change. Signature refusee.");
            ApkSigner.SignerConfig signer = new ApkSigner.SignerConfig.Builder(
                "JOBLY", privateKey, List.of(certificate)).build();
            new ApkSigner.Builder(List.of(signer))
                .setInputApk(source.toFile()).setOutputApk(signed.toFile())
                .setV1SigningEnabled(true).setV2SigningEnabled(true)
                .setV3SigningEnabled(true).setV4SigningEnabled(false)
                .build().sign();
            ApkVerifier.Result result = new ApkVerifier.Builder(signed.toFile()).build().verify();
            if (!result.isVerified() || !result.isVerifiedUsingV2Scheme() || !result.isVerifiedUsingV3Scheme()
                    || result.getSignerCertificates().size() != 1 || !expected(result.getSignerCertificates().get(0))) {
                return stop("Verification de la signature refusee. Aucun APK publie.");
            }
            String fingerprint = HEX.formatHex(digest(signed));
            Files.move(signed, output);
            terminal.printf("Signature verifiee. Fichier : %s%nSHA-256 : %s%n", RESULT, fingerprint);
            return 0;
        } finally {
            Files.deleteIfExists(signed);
            Files.deleteIfExists(source);
            Files.deleteIfExists(temporary);
        }
    }

    public static void main(String[] args) {
        int exit;
        try {
            exit = args.length == 0 ? run() : stop("Ne transmettez aucun argument.");
        } catch (Exception | LinkageError failure) {
            exit = stop("Echec. Verifiez le magasin, son mot de passe, le JDK et les fichiers du dossier.");
        }
        if (exit != 0) System.exit(exit);
    }
}
