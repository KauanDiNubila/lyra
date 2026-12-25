package app.lyra.plan.domain;

public class ImportAlreadyRunningException extends RuntimeException {

    public ImportAlreadyRunningException() {
        super("A plan import is already running, wait for it to finish");
    }
}
