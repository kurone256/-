import java.io.IOException;
import java.io.PrintWriter;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.PreparedStatement;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;

public class SetCommandServlet extends HttpServlet {

    private Connection dbConnection = null;

    @Override
    public void init() throws ServletException {
        try {
            Class.forName("org.sqlite.JDBC");
            String dbPath = "jdbc:sqlite:" + getServletContext().getRealPath("/WEB-INF") + "/users.db";
            dbConnection = DriverManager.getConnection(dbPath);
        } catch (Exception e) {
            throw new ServletException("DB接続エラー(SetCommand)", e);
        }
    }

    @Override
    protected void doGet(HttpServletRequest request, HttpServletResponse response) 
            throws ServletException, IOException {
        
        response.setContentType("application/json");
        response.setCharacterEncoding("UTF-8");
        PrintWriter out = response.getWriter();
        
        HttpSession session = request.getSession(false);
        if (session == null || session.getAttribute("loggedInUser") == null) {
            response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
            out.print("{\"success\": false, \"error\": \"ログインしていません\"}");
            out.flush();
            return;
        }

        String userId = (String) session.getAttribute("loggedInUser");
        String command = request.getParameter("command"); // "earthquake", "stop" など

        if (command == null) {
            response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
            out.print("{\"success\": false, \"error\": \"コマンドがありません\"}");
            out.flush();
            return;
        }

        try {
            // ★ 新しい "pendingCommand" カラムを更新
            String sqlUpdate = "UPDATE users SET pendingCommand = ? WHERE userId = ?";
            
            PreparedStatement pstmtUpdate = dbConnection.prepareStatement(sqlUpdate);
            pstmtUpdate.setString(1, command);
            pstmtUpdate.setString(2, userId);
            int rowsAffected = pstmtUpdate.executeUpdate();
            pstmtUpdate.close();
            
            if (rowsAffected > 0) {
                out.print("{\"success\": true}");
                System.out.println("ユーザー " + userId + " のコマンドを " + command + " にセットしました。");
            } else {
                out.print("{\"success\": false, \"error\": \"ユーザーが見つかりません\"}");
            }
        } catch (Exception e) {
            response.setStatus(HttpServletResponse.SC_INTERNAL_SERVER_ERROR);
            out.print("{\"success\": false, \"error\": \"DBエラー\"}");
        }
        out.flush();
    }
    
    @Override
    public void destroy() {
        try { if (dbConnection != null) dbConnection.close(); } catch (Exception e) { e.printStackTrace(); }
    }
}
